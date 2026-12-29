import * as T from 'three';
import { cairnGroves } from './cairn-groves';
import { lanternNight } from './festival';
import { waystations } from './waystations';
import { has, onRoad } from './roads';
import { fieldMap } from './valley-map';
import { makeHero } from './hero';
import { makeAurora, makePup } from './wonders';
import { makeCompanion, poseCompanion } from './companion';
import { basin, drape } from './basin';
import { valleyProps } from './valley-props';
import { screen } from './screen';
import { viewpoint } from './viewpoint';
import { daySeconds, ground, habitat, height } from './geography';
import { landmarks } from './valley-shots';
import { atmosphere } from './basin-light';
import { ravens } from './basin-flight';
import { crossingSet } from './crossing-set';
import { storyProps } from './story-props-live';
import { steadArt } from './stead-art';
import { climate } from './seasons';
import { treeHit } from './season-light';
import { breath, squall } from './season-air';
import { fieldTracks } from './season-tracks';
import { rangerStep } from './gait';
import { isRealm, type Site, type Valley } from './roam';
export { rangerStep };
const { sin, cos, PI } = Math;
const { smoothstep, clamp, damp } = T.MathUtils;
function canopy() {
  const horizon = new T.Color(),
    zenith = new T.Color(),
    sun = new T.Color();
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: horizon },
      zenith: { value: zenith },
      sun: { value: sun },
      night: { value: 0 },
      time: { value: 0 },
      front: { value: 0 },
    },
    vertexShader: `varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;
   uniform vec3 horizon, zenith, sun;
   uniform float night,time,front;
   float hash(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
   }
   float wash(vec2 p) {
      vec2 i=floor(p),a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),
        mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),a.x),a.y);
   }
   void main(){
    vec3 v=normalize(ray);
    float elevation=smoothstep(.014,.54,v.y);
    vec3 col=mix(horizon,zenith,elevation);
    float spot=distance(v,normalize(vec3(.34,.235,-1.)));
    vec2 st=v.xz/(.13+max(0.,v.y))*vec2(.88,1.5)+time*.006;
    float band=.64*wash(st)+.25*wash(st*3.4)+.11*wash(st*9.);
    float cloud=smoothstep(.5-front*.29,.75-front*.17,band)*smoothstep(.015,.15,v.y);
    vec3 silver=mix(horizon*1.24,zenith*.83,smoothstep(.56,.72,band));
    silver*=1.-.38*front;
    col=mix(col,silver,cloud*.78);
    col+=sun*(.29*exp(-spot*6.)+.19*exp(-spot*17.)+1.-smoothstep(.032,.036,spot))*(1.-.73*cloud);
    vec2 p=v.xz/max(.07,v.y)*49.;
    float star=fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.);
    col+=smoothstep(.978,1.,star)*night*elevation*(1.-smoothstep(.04,.16,length(fract(p)-.5)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(80, 32, 18), material);
  dome.renderOrder = -100;
  return { dome, horizon, zenith, sun, uniforms: material.uniforms };
}

function falloff(shadow = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'white');
  g.addColorStop(0.42, shadow ? '#ffffff9f' : '#ffffff49');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}
function disposeTree(tree: T.Object3D, retained: T.Texture[] = []) {
  const resources = new Set<T.Material | T.BufferGeometry | T.Texture>();
  tree.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) resources.add(o.geometry);
    if (o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Points || o instanceof T.Line)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        resources.add(m);
        if (m.map && !retained.includes(m.map)) resources.add(m.map);
      }
  });
  resources.forEach((r) => r.dispose());
}

export function drawValley(canvas: HTMLCanvasElement, v: Valley, reduced: boolean) {
  const { s } = v,
    renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const camera = new T.PerspectiveCamera(53, 1, 0.11, 450),
    scene = new T.Scene(),
    lens = viewpoint(reduced),
    display = screen(renderer, camera);
  const hero = makeHero(),
    pup = makePup(),
    companion = makeCompanion({ height: ground, walkable: v.nav.clear });
  const land = basin(s.seed),
    aurora = makeAurora(),
    sky = canopy();
  const fog = new T.FogExp2(0xebc694, 0.0185);
  scene.fog = fog;
  scene.background = fog.color;
  const sun = new T.DirectionalLight(0xffe1ae, 1.92),
    base = new T.HemisphereLight(0xfff3db, 0xa28f7e, 2.38);
  // Keep the key in a local, texel-snapped orthographic window. Thin
  // canopies use the prefiltered field. Actors and architecture occlude
  // sun in real time so a moving foot and its shadow plant together.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, bottom: -24, top: 24, near: 0.4, far: 108 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00042;
  sun.shadow.normalBias = 0.031;
  sun.shadow.radius = 1.5;
  const key = new T.Vector3(7, 10, 4.7).normalize();
  const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), key).normalize();
  const up = new T.Vector3().crossVectors(key, right);
  const snap = (n: number) => (Math.round((n * 1024) / 48) * 48) / 1024;
  scene.add(sun.target);
  const door = new T.PointLight(0xffad55, 4, 7, 1.68);
  door.position.set(-20, 4, 39);
  const ink = falloff(true),
    blur = falloff();
  const gusts = squall(s.seed),
    plume = breath(scene, blur),
    pant = breath(scene, blur, true);
  scene.add(gusts.mesh);
  const shade = new T.PlaneGeometry(1, 1),
    smoke = new T.MeshBasicMaterial({
      map: ink,
      color: 0x221824,
      opacity: 0.61,
      depthWrite: false,
      transparent: true,
    });
  function shadow(size: number, mobile = false) {
    const m = new T.Mesh(mobile ? new T.PlaneGeometry(1, 1, 4, 4) : shade, smoke);
    m.rotation.x = -PI / 2;
    m.scale.set(size, size, 1);
    return m;
  }
  const boots = shadow(1.86, true),
    paws = shadow(1.43, true);
  function contact(mesh: T.Mesh, x: number, y: number, z: number) {
    if (mesh.position.x === x && mesh.position.y === y && mesh.position.z === z) return;
    mesh.position.set(x, y, z);
    // The crossings run north/south. Trace their grade at the rider's x
    // so the edge of a shadow never stretches down to the riverbed.
    const deck = ground(x, z) !== height(x, z);
    drape(mesh, deck ? (_, along) => ground(x, along) : land.surface, 0.026);
  }
  const lamp = new T.PointLight(0xffa550, 1.83, 5, 1.65);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: blur,
      color: 0xff983e,
      transparent: true,
      opacity: 0.41,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(1.11);
  hero.lantern.add(lamp, halo);
  scene.add(land.root, hero.root, pup.root, sun, base, sky.dome, aurora.root, boots, paws);
  const scenery = new T.Group(),
    flock = ravens(s.seed),
    air = atmosphere(v);
  scene.add(scenery, flock.mesh);
  const props = valleyProps(v, scenery, shadow, land.surface);
  const set = s.opening ? crossingSet(v) : null;
  const story = s.opening ? storyProps(v) : null;
  const orchard = cairnGroves(v, blur);
  scenery.add(orchard.root);
  const festival = lanternNight(s, blur);
  scene.add(festival.root);
  const posts = s.roads ? waystations(v, blur, hero.lantern) : null;
  if (posts) scenery.add(posts.root);
  const stead = s.home ? steadArt(v, blur) : null;
  if (stead) scenery.add(stead.root);
  if (story && set) scenery.add(set.root, story.root, door);
  air.apply(scenery, true);
  air.apply(land.root);
  air.apply(hero.root, false, true);
  air.apply(pup.root, false, true);
  const marker = new T.Mesh(
    new T.OctahedronGeometry(0.151),
    new T.MeshBasicMaterial({ color: 0xffdf77, fog: false }),
  );
  marker.scale.y = 1.58;
  const spark = halo.clone();
  spark.scale.setScalar(1.3);
  marker.add(spark);
  scene.add(marker);
  const ring = new T.Mesh(
    new T.RingGeometry(0.74, 0.8, 64),
    new T.MeshBasicMaterial({ color: 0xffdc86, side: T.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  ring.rotation.x = -PI / 2;
  scene.add(ring);
  const flakes = new T.InstancedMesh(
    new T.BoxGeometry(0.06, 0.073, 0.05),
    new T.MeshBasicMaterial({ color: 0xffdb76 }),
    18,
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  const burst = new T.Vector3(),
    mat = new T.Matrix4();
  let hitTime = -9;
  function hit(p: Site) {
    props.hit(p);
    hitTime = s.time;
    burst.set(
      s.x + sin(s.yaw) * 0.95,
      ground(s.x, s.z) + (p.kind === 'wood' ? 0.94 : 0.46),
      s.z + cos(s.yaw) * 0.95,
    );
    flakes.material.color.setHex(
      p.kind === 'flint' || p.kind === 'frost' ? 0xbadfed : p.kind === 'wood' ? 0xffb763 : 0xffde77,
    );
  }
  const tracks = fieldTracks(pup.root);
  scene.add(tracks.mesh);
  const focus = new T.Vector3(),
    sunrise = new T.Color(0xffbb78),
    night = new T.Color(0x405679),
    mint = new T.Color(0xa9ccd2);
  const orbitTarget = new T.Vector3(),
    orbitEye = new T.Vector3(),
    procession = new T.Vector3();
  let tracking = false;
  const frameLandmark = landmarks(v);
  const pointer = new T.Raycaster();
  const colors = {
    frost: new T.Color(0xc5d7f2),
    vale: new T.Color(0xe6d6be),
    fen: new T.Color(0x97c2b5),
    crag: new T.Color(0xe6af95),
    snow: new T.Color(0xa6c5dc),
    shower: new T.Color(0x82979d),
    squall: new T.Color(0x9caec7),
    pink: new T.Color(0xfacca0),
    haze: new T.Color(0xc9dfd4),
    overcast: new T.Color(0x6c8496),
  };
  let yaw = s.yaw - PI,
    w = 0,
    h = 0,
    offset = 0;
  let map: ReturnType<typeof fieldMap> | undefined,
    wasMap = false;
  function atlas() {
    return (map ??= fieldMap(v, reduced));
  }
  function draw(delta: number, dt: number, reading: boolean, overview = false) {
    if ((wasMap && !overview) || canvas.clientWidth !== w || canvas.clientHeight !== h) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      display.resize(camera.aspect);
    }
    wasMap = overview;
    const t = s.time + 84,
      phase = (t % daySeconds) / daySeconds;
    const dusk = smoothstep(phase, 0.365, 0.52) - smoothstep(phase, 0.79, 0.99);
    const dark = smoothstep(phase, 0.47, 0.61) - smoothstep(phase, 0.76, 0.945);
    const dawn = Math.max(1 - smoothstep(phase, 0.045, 0.155), smoothstep(phase, 0.917, 1));
    const ember = Math.max(dusk, dawn);
    const { ice: snow, bog: wet, red } = habitat(s.x, s.z);
    const c = climate(s);
    const frost = Math.max(c.snow, snow);
    const front = Math.max(c.rain, c.flurry);
    const storm = Math.max(snow * 0.58, wet, front);
    const green = Math.min(1, c.bloom + c.sun);
    fog.color
      .copy(colors.vale)
      .lerp(colors.haze, 0.81 * green)
      .lerp(colors.crag, red)
      .lerp(colors.fen, wet)
      .lerp(colors.frost, frost)
      .lerp(sunrise, ember * (1 - storm) * 0.69)
      .lerp(colors.pink, ember * (1 - storm) * 0.43 * c.snow)
      .lerp(colors.shower, c.rain * 0.95)
      .lerp(colors.squall, c.flurry * 0.86)
      .lerp(night, dark);
    fog.density = 0.0121 + 0.0075 * storm + 0.0014 * dark + 0.008 * c.rain + 0.021 * c.flurry * c.flurry;
    sky.horizon.copy(fog.color);
    sky.zenith
      .setHex(0x527e97)
      .lerp(mint, 0.39 * storm)
      .lerp(night, ember * 0.73)
      .lerp(colors.overcast, front * 0.93)
      .multiplyScalar(1 - 0.66 * dark);
    sky.sun.setHex(0xffe9af).multiplyScalar((1.92 - dark * 1.58) * (1 - 0.82 * storm));
    sky.uniforms.front.value = front;
    sky.uniforms.night.value = dark * (1 - front);
    sky.uniforms.time.value = reduced ? 0 : t;
    sun.intensity = (2.72 - 1.07 * dark) * (1 - 0.55 * storm);
    sun.color
      .setHex(0xffe4ba)
      .lerp(colors.frost, 0.67 * frost)
      .lerp(sunrise, ember * 0.68)
      .lerp(mint, storm)
      .lerp(mint, dark);
    base.color
      .setHex(0xcadceb)
      .lerp(fog.color, 0.13)
      .lerp(night, dark * 0.72);
    base.groundColor
      .setHex(0xbc8e66)
      .lerp(colors.haze, 0.28 * green)
      .lerp(colors.snow, frost)
      .lerp(night, dark);
    base.intensity = 2.08 + 0.48 * storm - 0.79 * dark;
    lamp.intensity = 0.86 + dark * 2.18 + 0.59 * front;
    door.intensity = 3.8 + dark * 5.2;
    door.position.set(-20, 4, 39);
    flock.update(s.time, reduced, c);
    const traffic = v.traffic();
    const caravan = traffic?.stage === 'travel';
    set?.update(reduced, traffic);
    if (has(s, 'lantern')) {
      lamp.intensity *= 1.42;
      lamp.distance = 8;
      halo.scale.setScalar(1.48);
    }
    story?.update(reduced);
    const { act, action, duration, cycles } = v.task();
    const working = s.work > 0,
      atHome = working && v.target?.kind === 'home',
      resting =
        atHome && (s.home?.intent === 'rest' || (s.home?.intent === 'farm' && s.farm?.job === 'warm')),
      sewing = atHome && action === 'braid' && s.home?.project !== 'line',
      activity = !working
        ? null
        : resting
          ? 'rest'
          : sewing || (s.crafting && s.goal !== 'crag')
            ? 'sew'
            : act,
      progress = resting ? s.work / (duration * cycles) : (s.work / duration) % 1;
    stead?.update(reduced, dark, door, atHome && activity === 'craft' && !action);
    const { x, z } = s,
      y = ground(x, z);
    const ferry = x < 0,
      deckX = ferry ? -32 : 32;
    const betweenBanks = onRoad(s, ferry ? 'ferry' : 'lift') && Math.abs(x - deckX) < 1.3;
    const deckRange = ferry ? 5.5 : 7.5;
    const riding = betweenBanks && Math.abs(z - 12) < deckRange;
    const moving = v.walking && !riding;
    hero.root.position.set(x, y, z);
    hero.root.rotation.y = s.yaw - PI;
    hero.equip(s.worn.includes('fen'), s.worn.includes('crag'));
    hero.pose(
      t,
      moving ? (s.metres * PI) / rangerStep : 0,
      0,
      0,
      0,
      s.done ? 3 : 0,
      false,
      0,
      s.bag.wood / 3,
      false,
      activity,
      progress,
      undefined,
      s.worn.includes('frost'),
      {
        ground,
        line: s.opening?.line,
        reveal: s.opening?.reveal,
        metres: s.metres,
        moving,
        kind: v.target?.kind,
        place: v.target?.place,
        action: atHome && !sewing ? action : undefined,
        actionProgress: s.work / (duration * cycles),
        reduced,
      },
    );
    contact(boots, x, y, z);
    // Keep the tracker in ground coordinates and ease its rendered pose
    // onto the moving deck. The stride pauses along with the ranger's.
    const m = { ...companion.update(delta, x, z, s.yaw) };
    if (betweenBanks) {
      const seated = 1 - smoothstep(Math.abs(z - 12), deckRange, deckRange + 0.92);
      m.x = T.MathUtils.lerp(m.x, clamp(m.x, deckX - 1.13, deckX + 1.13), seated);
      m.z = T.MathUtils.lerp(m.z, clamp(m.z, z - 0.91, z + 0.91), seated);
      m.y = ground(m.x, m.z);
      m.gait *= 1 - seated;
    }
    poseCompanion(pup, m, t, ground);
    plume(t, hero.root, reduced ? 0 : frost, !moving && !working && !riding);
    pant(t, pup.root, reduced ? 0 : frost, m.resting && !riding);
    tracks.update(delta, c, frost, hero.footfalls, m);
    contact(paws, m.x, m.y, m.z);
    const age = s.time - hitTime;
    flakes.visible = !reduced && age < 0.54;
    if (flakes.visible) {
      for (let i = 0; i < 18; i++) {
        mat
          .makeRotationX(age * 12 + i)
          .setPosition(
            burst.x + sin(i * 2.4) * age * 1.66,
            burst.y + (2.5 + cos(i) * 1.26) * age - 6.4 * age ** 2,
            burst.z + cos(i * 2.4) * age * 1.66,
          );
        flakes.setMatrixAt(i, mat);
      }
      flakes.instanceMatrix.needsUpdate = true;
    }
    const dst = v.target;
    ring.visible = marker.visible = !!dst && !atHome;
    if (dst && !atHome) {
      const d = Math.hypot(x - dst.x, z - dst.z),
        top = isRealm(dst.kind) ? 4.5 : dst.kind === 'tower' ? 5 : dst.kind === 'wood' ? 2.56 : 1.56;
      marker.position.set(
        dst.x,
        ground(dst.x, dst.z) + top + Math.min(3, 0.045 * d) + (reduced ? 0 : 0.08 * sin(t * 3)),
        dst.z,
      );
      marker.scale.setScalar(clamp(d / 11, 1, 3.8));
      marker.scale.y *= 1.47;
      marker.rotation.y = reduced ? 0 : t * 1.68;
      ring.visible = d < 19;
      if (
        ring.visible &&
        (ring.position.x !== dst.x || ring.position.z !== dst.z || ring.scale.x !== dst.reach + 0.2)
      ) {
        ring.position.set(dst.x, ground(dst.x, dst.z), dst.z);
        ring.scale.set(dst.reach + 0.2, dst.reach + 0.2, 1);
        drape(ring, land.surface, 0.044);
      }
    }
    const portrait = clamp((1.4 - camera.aspect) / 0.9, 0, 1),
      short = clamp((710 - h) / 350, 0, 1);
    const change = s.yaw - PI - yaw;
    if ((v.walking || working || s.opening?.reveal) && !reduced)
      yaw += clamp(atan(change), -0.97, 0.97) * (1 - Math.exp(-dt * 1.89));
    // Turn to a three-quarter view beside a small tree. A straight
    // following camera otherwise puts the canopy directly above the hood.
    const byTree =
      (v.target?.kind === 'cairn' || s.wait > 0) &&
      has(s, 'festival') &&
      v.stones.some((p) => s.groves.trees[p.id] && (x - p.x) ** 2 + (z - p.z) ** 2 < 7);
    const shot = lens.frame(
      {
        yaw: yaw + (byTree && !reduced ? 1.09 : working && !reduced ? 0.51 : 0),
        tilt: 0.176 + 0.054 * portrait + 0.059 * short,
      },
      dt,
    );
    const radius = (7.42 + portrait * 1.7 + short * 0.75) * shot.scale;
    const lead = shot.manual ? 0 : 0.97;
    focus.set(x - lead * sin(shot.yaw), y + 0.96 - 0.46 * short, z - lead * cos(shot.yaw));
    const cx = focus.x + sin(shot.yaw) * cos(shot.tilt) * radius,
      cz = focus.z + cos(shot.yaw) * cos(shot.tilt) * radius;
    camera.position.set(cx, Math.max(ground(cx, cz) + 0.53, focus.y + sin(shot.tilt) * radius), cz);
    const shift = reading && w >= 900 ? Math.min(224, 0.19 * w) : 0;
    offset = reduced || Math.abs(shift - offset) < 0.5 ? shift : damp(offset, shift, 10, dt);
    if (offset) camera.setViewOffset(w, h, offset, 0, w, h);
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.fov = 51 + portrait * 9;
    const opening = s.opening;
    const show = opening && !shot.manual && !reduced && lens.zoomLevel === 1;
    const reveal = opening?.reveal ?? 0,
      progressConvoy = opening?.convoy ?? 0;
    const follow = !!(
      show &&
      set &&
      opening.follow !== false &&
      (caravan || (progressConvoy > 0 && progressConvoy < 1))
    );
    stead?.frame(camera, focus, dt, portrait, !!show && !follow && !reveal);
    if (show && !follow && !reveal && frameLandmark(camera, focus, portrait))
      marker.visible = ring.visible = false;
    if (show && s.time < 5) {
      // Pull in from the croft. The gap between the first birches points at
      // the silent bell and the two white summits beyond the gorge.
      const k = 1 - smoothstep(s.time, 0.4, 5);
      camera.position.lerp(orbitEye.set(x + 2.1, y + 4.06, z + 10.2), k);
      focus.lerp(orbitTarget.set(x - 0.85, y + 1.74, z - 3.4), k);
    }
    if (show && reveal > 0) {
      // The cut is on the handoff. The arc follows the coil over the
      // ranger's right shoulder, then eases back into the play camera.
      const swing = smoothstep(reveal, 1.13, 2.14),
        out = smoothstep(reveal, 1.91, 2.6);
      const a = 2.57 - 2.23 * swing + 0.12 * (1 - smoothstep(reveal, 0, 1));
      const close = (2.44 + 0.31 * (1 - smoothstep(reveal, 0, 0.93)) + 0.16 * swing) * (1 + 0.15 * portrait);
      orbitEye
        .set(close * sin(a), 1.7 + 0.41 * swing, close * cos(a))
        .applyQuaternion(hero.root.quaternion)
        .add(hero.root.position);
      orbitTarget
        .set(0.2 - 0.12 * swing, 1.38 - 0.13 * swing, -0.25 + 0.41 * swing)
        .applyQuaternion(hero.root.quaternion)
        .add(hero.root.position);
      camera.position.lerp(orbitEye, 1 - out);
      focus.lerp(orbitTarget, 1 - out);
      camera.fov = T.MathUtils.lerp(39 + 16 * portrait, camera.fov, out);
      lamp.intensity *= 0.4 + 0.6 * out;
      const flash = smoothstep(reveal, 0.33, 1) - smoothstep(reveal, 1.19, 1.81);
      door.position.lerp(
        orbitEye.set(1.19, 2.14, -1.32).applyQuaternion(hero.root.quaternion).add(hero.root.position),
        flash,
      );
      door.intensity += 2.4 * flash;
      marker.visible = ring.visible = false;
    }
    // Hand the cutaway back to the ranger as the camera leaves the
    // crossing. The convoy can still be travelling beyond the frame.
    let crossingInFocus = false;
    if (
      reduced &&
      opening?.follow &&
      !shot.manual &&
      lens.zoomLevel === 1 &&
      (caravan || (progressConvoy > 0 && progressConvoy < 1))
    ) {
      const bank = (caravan ? traffic.route : opening.choice) === 'lift' ? 32 : -32;
      focus.set(bank, 0, 12);
      camera.position.set(bank + 18.4 + 11 * portrait, 23.5 + 11 * portrait, 32 + 14 * portrait);
      marker.visible = ring.visible = false;
    } else if (follow && set && caravan) {
      const elapsed = traffic.elapsed;
      const high = traffic.route === 'lift';
      if (!tracking || !dt) procession.copy(set.focus);
      procession.lerp(set.focus, 1 - Math.exp(-dt * 5));
      const entering = smoothstep(elapsed, 0, 4) * (1 - smoothstep(elapsed, 66, 72));
      crossingInFocus = entering > 0.5;
      // Keep the sightline inside the narrow loading gates. Once clear,
      // move broadside to see the signal pass between the two outriders.
      const pulse = (a: number, b: number, c: number, d: number) =>
        smoothstep(elapsed, a, b) - smoothstep(elapsed, c, d);
      const handoff = high ? pulse(26, 32, 38, 45) : 0;
      const river = high ? pulse(13, 18, 19.7, 22) + pulse(45, 49, 50.7, 53) : pulse(18, 24, 31.8, 35.3);
      const scarf = high ? pulse(46.4, 48.9, 50.6, 53) : pulse(26, 28.9, 31.8, 34.2);
      const leaving = smoothstep(elapsed, high ? 59 : 53, high ? 65 : 62);
      const width = 1 + 0.29 * portrait;
      orbitEye.copy(procession);
      if (high) {
        orbitEye.x += width * (0.87 + 5 * river + 20 * handoff - 3.5 * leaving);
        orbitEye.z += width * (6.7 - 4.7 * river + 3 * handoff + 1.6 * leaving);
        orbitEye.y += 2.07 + 0.63 * river + 11 * handoff + 3 * leaving;
      } else {
        const uphill = pulse(31.5, 37, 52, 60);
        orbitEye.x += width * (0.78 + 5.46 * river + 1.97 * leaving);
        orbitEye.z += width * (7.25 - 5.08 * river + 1.11 * leaving);
        orbitEye.y += 2.74 + 0.69 * river + 3.73 * uphill + 3.25 * leaving;
      }
      // The last rider answers the signal with the same blue scarf the
      // ranger spotted on the ridge. Catch the gesture even on a phone.
      orbitEye.lerp(procession, 0.34 * scarf);
      orbitEye.y = Math.max(orbitEye.y, ground(orbitEye.x, orbitEye.z) + 1.31);
      camera.position.lerp(orbitEye, entering);
      // Reuse the mill light for spill from the guide's raised lantern.
      // Fade it at each handoff so the light never sweeps across the gorge.
      door.position.copy(procession);
      door.position.x += 1.2;
      door.position.y += 1.16;
      door.position.z += 1.36;
      door.intensity = (2.5 + 3.2 * dark + 2 * storm) * entering * (1 - handoff);
      // Rise clear of both roofs when drifting back to the ranger.
      if (elapsed > 66) camera.position.y += 54 * entering * (1 - entering);
      focus.lerp(procession, entering);
      focus.x += 0.47 * scarf;
      focus.y += 0.38 * scarf;
      focus.z -= 0.33 * scarf;
      marker.visible = ring.visible = false;
    } else if (follow && set) {
      const elapsed = 65 * progressConvoy;
      if (!tracking || !dt) procession.copy(set.focus);
      procession.lerp(set.focus, 1 - Math.exp(-dt * 6));
      const across = opening?.choice === 'lift' ? 1 : -1;
      const swing = smoothstep(elapsed, across > 0 ? 14 : 24, across > 0 ? 30 : 42);
      const entering = smoothstep(elapsed, 0, 3.6) * (1 - smoothstep(elapsed, 59, 65));
      crossingInFocus = entering > 0.5;
      const boarding =
        opening?.choice === 'ferry' ? smoothstep(elapsed, 21, 30) - smoothstep(elapsed, 33, 43) : 0;
      const angle = across * (0.42 + 0.72 * swing - 0.61 * boarding);
      const dist = 11.3 + 3.1 * portrait;
      orbitEye.copy(procession);
      orbitEye.x += sin(angle) * dist;
      orbitEye.z += cos(angle) * dist;
      orbitEye.y += 6.5 + 2.6 * swing + 1.63 * boarding;
      orbitEye.y = Math.max(orbitEye.y, ground(orbitEye.x, orbitEye.z) + 3);
      camera.position.lerp(orbitEye, entering);
      focus.lerp(procession, entering);
      // Pull wide enough to see both shores on the trip back.
      if (elapsed > 59) {
        const pull = 4 * entering * (1 - entering);
        camera.position.y += 14 * pull;
        camera.position.z += 7.3 * pull;
      }
      marker.visible = ring.visible = false;
    }
    if (show && !follow && s.roads && has(s, 'festival') && s.wait > 0) {
      const elapsed = s.time - s.roads.celebrated;
      if (elapsed <= 24) {
        const blend = smoothstep(elapsed, 0, 3) * (1 - smoothstep(elapsed, 20, 24));
        const pan = smoothstep(elapsed, 2, 19);
        orbitEye.set(-11.7 - 3 * pan, 6.9 + 6 * pan, -22.6 + 2 * pan);
        orbitTarget.set(-10, 5.5 + 6 * pan, -34.5);
        camera.position.lerp(orbitEye, blend);
        focus.lerp(orbitTarget, blend);
      }
    }
    tracking = follow;
    // Keep distant banks in the squall. A wide establishing shot should
    // still see its subject through roughly the same optical depth as play.
    const range = camera.position.distanceTo(focus);
    fog.density *= 1 - smoothstep(range, 11, 27) * (0.18 + 0.42 * front);
    camera.updateProjectionMatrix();
    sun.target.position
      .copy(right)
      .multiplyScalar(snap(focus.dot(right)))
      .addScaledVector(up, snap(focus.dot(up)))
      .addScaledVector(key, focus.dot(key));
    sun.position.copy(sun.target.position).addScaledVector(key, 57);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    sky.dome.position.copy(camera.position);
    aurora.root.position.set(x, 0, z);
    aurora.pose(reduced ? 0 : t, dark * (0.33 + 0.66 * frost) * (1 - 0.86 * front));
    if (overview) {
      atlas().draw(renderer, dt, m);
      return;
    }
    festival.update(camera, reduced);
    orchard.update(camera, dark, reduced);
    gusts.update(s.time, dark, reduced, focus, c);
    land.update(t, dark, reduced, camera, focus, c);
    props.update(dark, reduced, camera);
    posts?.update(camera, dark, reduced, door);
    air.update(
      camera,
      renderer,
      hero.root.position,
      pup.root.position,
      dark,
      reduced,
      c,
      crossingInFocus ? procession : undefined,
    );
    display.draw(scene);
  }
  function atan(a: number) {
    return Math.atan2(sin(a), cos(a));
  }
  function pick(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    pointer.setFromCamera(
      new T.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    );
    const candidates = [...props.candidates];
    if (story && set) candidates.push(story.root, ...set.candidates);
    if (stead) candidates.push(stead.root);
    if (posts) candidates.push(posts.root);
    if (has(s, 'festival')) candidates.push(orchard.root);
    for (const hit of pointer.intersectObjects(candidates, true)) {
      let obj: T.Object3D | null = hit.object;
      if (obj instanceof T.Sprite || (obj instanceof T.Mesh && obj.geometry === shade)) continue;
      if (obj instanceof T.Mesh) {
        const map = obj.material.map;
        if (hit.uv && obj.material.alphaTest && map?.isDataTexture) {
          const surface = obj.material.userData.crown ? treeHit(map, hit.uv, climate(s).snow) : map;
          const { width, height, data } = surface.image;
          const i = Math.floor(hit.uv.x * width),
            j = Math.floor(hit.uv.y * height);
          if (data[4 * (j * width + i) + 3] < obj.material.alphaTest * 255) continue;
        }
      }
      if (air.clipped(hit, camera)) continue;
      let p: Site | undefined;
      while (obj && obj.visible) {
        p ??= obj.userData.site;
        obj = obj.parent;
      }
      if (!obj && p) return p;
    }
  }
  return {
    draw,
    lens,
    pick,
    hit,
    atlas,
    dispose() {
      if (map) disposeTree(map.world);
      disposeTree(scene);
      ink.dispose();
      blur.dispose();
      sun.shadow.dispose();
      air.dispose();
      display.dispose();
      renderer.dispose();
    },
  };
}
