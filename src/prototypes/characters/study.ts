import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { enamel, printPass } from './enamel';

import { performances } from './performance';
import { quayFrames, quayNames, stageSize } from './landing';

export const subjects = ['Noa', 'Yuki', 'Rin', 'Lyra', 'Saffron', 'Nacre', 'Kagari', 'Static', ...quayNames] as const;
export type Subject = typeof subjects[number];
type Point = [number, number, number];
// Match the live neutral head camera to the offline colour/clay sheet.
export const crowns: Partial<Record<Subject, { center: Point; span: number }>> = {
  Static: { center: [-.29, 5.63, .05], span: 1.18 },
};
type Framing = {
  center: Point;
  span: number;
  portrait: Point;
  width: number;
  background: number;
  paper: number;
  ink: number;
  portraitSpan?: number;
  angle?: [number, number];
  neutral?: { center: Point; portrait: Point; width: number; span: number };
};

// Camera units for the untrimmed reference, or the left-hand figure on Yuki's sheet.
const framing: Record<Subject, Framing> = {
  ...quayFrames,
  Saffron: {
    center: [0, 3.0085888, 0], span: 6.144, portrait: [-.39, 5.187, 0], portraitSpan: 2.1, width: 4.45,
    neutral: { center: [0, 3.25, 0], portrait: [0, 5.55, 0], width: 6.2, span: 7 },
    background: 0x40bfc3, paper: 0xffe8c5, ink: 0x431c18,
  },
  Nacre: {
    center: [0, 724 / 240, 0], span: 6.4, portrait: [-.06, 5.18, .15], portraitSpan: 2.25, width: 4.3,
    neutral: { center: [0, 3.1, 0], portrait: [0, 5.2, 0], width: 5.8, span: 6.85 },
    background: 0x132e48, paper: 0xd6ebff, ink: 0x312754,
  },
  Kagari: {
    center: [0, 2.904, 0], span: 6.144, portrait: [-.16, 5.216, .3], portraitSpan: 1.68, width: 4.32,
    neutral: { center: [0, 2.95, 0], portrait: [0, 5.22, 0], width: 8.4, span: 6.85 },
    background: 0xe9c89f, paper: 0xf5e5d6, ink: 0x52241c,
  },
  Static: {
    center: [0, 2.964, 0], span: 6.144, portrait: [-.4, 4.914, 0], portraitSpan: 2.2, width: 4.4,
    neutral: { center: [0, 3, 0], portrait: [0, 5, 0], width: 6.4, span: 6.6 },
    background: 0xbf698a, paper: 0xf5d8e3, ink: 0x321b30,
  },
  Lyra: {
    center: [0, 3.335, -0.975], span: 6.73, portrait: [0, 5.30, -0.31], width: 5.37,
    angle: [Math.PI / 2, 0],
    neutral: { center: [0, 3.35, -0.15], portrait: [0, 5.45, 0], width: 7.0, span: 7.13 },
    background: 0x50404a, paper: 0xeadddd, ink: 0x391f32,
  },
  Noa: {
    center: [0, 3.4, 0], span: 6.4, portrait: [0, 4.88, 0], width: 4.04,
    neutral: { center: [0, 3.15, 0], portrait: [0, 4.88, 0], width: 6.4, span: 7.02 },
    background: 0x14142a, paper: 0xd6d3ec, ink: 0x292742,
  },
  Yuki: {
    center: [0, 3, 0], span: 844 / 136, portrait: [0.13, 4.62, 0], width: 3.83,
    background: 0x999999, paper: 0xd3e4e8, ink: 0x243953,
  },
  Rin: {
    center: [0.215, -0.625, 0.88], span: 6.43, portrait: [0, 1.03, 0.94], width: 5,
    angle: [-0.35, 0.558],
    neutral: { center: [0, -0.75, 0], portrait: [0, 1.57, 0], width: 6.75, span: 8.35 },
    background: 0x343337, paper: 0xe5dadd, ink: 0x302836,
  },
};

export type Study = Awaited<ReturnType<typeof loadStudy>>;
export async function loadStudy(name: Subject, url: string) {
  const frame = framing[name];
  const isResident = name in quayFrames;
  const print = name === 'Lyra' ? { figure: printPass(), portrait: printPass() } : null;
  const { scene: group, animations } = await new GLTFLoader().loadAsync(url);
  const scene = new T.Scene();
  scene.add(group);
  const mixer = new T.AnimationMixer(group);
  const player = isResident ? performances(mixer, animations) : undefined;
  const space = stageSize[name as keyof typeof stageSize];
  const motion = animations.find((a) => /idle/i.test(a.name));
  const neutral = animations.find((a) => /t.?pose/i.test(a.name));
  const idle = motion && mixer.clipAction(motion).play();
  const arms = neutral && mixer.clipAction(neutral);
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 80);
  const perspective = new T.PerspectiveCamera(30, 1, 5, 45);
  let lens: [number, number, number, number] | undefined;
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  const geometries = new Set<T.BufferGeometry>();
  const unlit = new Map<T.Material, T.MeshBasicMaterial>();
  const ink = new T.LineBasicMaterial({ color: frame.ink, transparent: true, opacity: 0.68 });
  const poseGuides: Array<(neutral: boolean) => void> = [];
  let guides = 0;
  function surface(m: T.MeshStandardMaterial) {
    // Keep the baked light and individual texels of the harbour cast.
    if (isResident && m.map && !textures.has(m.map)) {
      m.map.minFilter = m.map.magFilter = T.NearestFilter;
      m.map.generateMipmaps = false;
      m.map.needsUpdate = true;
    }
    materials.add(m);
    for (const t of Object.values(m)) if (t instanceof T.Texture) textures.add(t);
    if (name === 'Rin' || m instanceof T.MeshBasicMaterial) return m;
    if (!unlit.has(m)) {
      const painted = name === 'Lyra' ? enamel(m) : new T.MeshBasicMaterial({
        color: m.color, map: m.map, opacity: m.opacity, transparent: m.transparent,
        depthWrite: m.depthWrite, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors,
      });
      // The Arcade characters carry painted gradients in linear vertex colours.
      // Preserve the paint and add the same soft key in every inspection view.
      if (frame.portraitSpan && !isResident) painted.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 formNormal;\n' + shader.vertexShader
          .replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1')
          .replace('#include <project_vertex>', '#include <project_vertex>\nformNormal = normalMatrix * objectNormal;');
        shader.fragmentShader = 'varying vec3 formNormal;\n' + shader.fragmentShader
          .replace('#include <opaque_fragment>', `
            vec3 n = normalize(formNormal) * (gl_FrontFacing ? 1. : -1.);
            float keyLight = dot(n, normalize(vec3(-.55,.76,.61)));
            float lightBand = smoothstep(-.18,.10,keyLight);
            float edgeLight = pow(1. - clamp(abs(n.z),0.,1.), 3.) * max(0., n.y-.75*n.x);
            outgoingLight *= mix(vec3(.64,.65,.72),vec3(.86),lightBand) + .34*max(0.,keyLight);
            outgoingLight += vec3(.15,.11,.10)*edgeLight;
            #include <opaque_fragment>`)
          .replace('#include <colorspace_fragment>', `
            #include <colorspace_fragment>
            float fleck = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            gl_FragColor.rgb += (fleck-.5) * .027;`);
      };
      materials.add(painted);
      unlit.set(m, painted);
    }
    return unlit.get(m)!;
  }
  group.traverse((o) => {
    if (o.userData.profileLens) lens = o.userData.profileLens;
    if (o.userData.guides?.length) {
      const data = new T.BufferGeometry();
      const position = new T.Float32BufferAttribute(o.userData.guides, 3);
      data.setAttribute('position', position);
      if (o.userData.guidesTPose?.length) {
        if (o.userData.guidesTPose.length !== position.array.length) throw Error('Guide topology changed on ' + o.name);
        poseGuides.push((neutral) => {
          position.array.set(neutral ? o.userData.guidesTPose : o.userData.guides);
          position.needsUpdate = true;
          data.computeBoundingSphere();
        });
      }
      geometries.add(data);
      const segments = new T.LineSegments(data, ink);
      segments.layers.set(1);
      o.add(segments);
      guides++;
    }
    if (!(o instanceof T.Mesh)) return;
    geometries.add(o.geometry);
    o.material = Array.isArray(o.material) ? o.material.map(surface) : surface(o.material);
  });
  const key = new T.DirectionalLight(0xf0f7ff, 1.91);
  key.position.set(-3, 4, 6);
  const rim = new T.DirectionalLight(0xa9ccff, 2.1);
  rim.position.set(3, 1, -2);
  const fill = new T.DirectionalLight(0xfff6ed, 0.94);
  fill.position.set(1, -2, 4);
  const ambient = new T.HemisphereLight(0xfffbff, 0xd7e1fc, 2.02);
  scene.add(ambient, key, rim, fill);

  // Render hidden lines against the same deformed mesh, even for skinned models.
  const paper = new T.MeshBasicMaterial({
    side: T.DoubleSide, color: frame.paper, polygonOffset: true,
    polygonOffsetFactor: 1, polygonOffsetUnits: name === 'Lyra' ? 2350 : 1,
  });
  const lines = new T.MeshBasicMaterial({
    color: frame.ink, wireframe: true, transparent: true,
    opacity: name === 'Yuki' || isResident ? 0.88 : 0.35, depthWrite: false, side: T.DoubleSide,
  });
  const clay = new T.MeshStandardMaterial({ color: 0xcac3bc, roughness: 0.88, side: T.DoubleSide });
  // In inspection captures the light grazes the surface from camera left.
  // This reveals facets on areas that are dark or heavily painted in the export.
  const rake = new T.DirectionalLight(0xffffff, 3.5);
  rake.visible = false;
  scene.add(rake);
  // Noa's reference has coarse square pixels. Render only the beauty view at
  // that resolution so the portrait and topology stay sharp under magnification.
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter, magFilter: T.NearestFilter, colorSpace: T.SRGBColorSpace,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({
    map: target.texture, depthTest: false, depthWrite: false,
  }));
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  // Cache an orbit envelope from actual exported positions, including both
  // wing tips. The camera stays still during the breathing cycle.
  const bounds = new Map<boolean, T.Vector3[]>();
  function silhouette(neutral: boolean) {
    if (!bounds.has(neutral)) {
      const samples: T.Vector3[] = [];
      group.updateMatrixWorld(true);
      group.traverse(o => {
        if (!(o instanceof T.Mesh)) return;
        const count = o.geometry.attributes.position.count;
        for (let i = 0; i < count; i += Math.max(1, Math.floor(count / 75))) {
          samples.push(o.getVertexPosition(i, new T.Vector3()).applyMatrix4(o.matrixWorld));
        }
      });
      bounds.set(neutral, samples);
    }
    return bounds.get(neutral)!;
  }
  flat.position.z = 1;
  let tPose = false;
  function setPose(value: boolean) {
    if (!arms || value === tPose) return;
    tPose = value;
    for (const update of poseGuides) update(value);
    mixer.stopAllAction();
    if (player) player.pose(value);
    else if (value) arms.reset().play();
    else idle?.reset().play();
    mixer.setTime(0);
  }
  function animate(dt: number, weight: number) {
    if (!idle || tPose) return;
    if (player) { if (weight) player.tick(dt); return; }
    idle.setEffectiveWeight(weight);
    if (weight) mixer.update(dt);
    else mixer.setTime(0);
  }
  function draw(
    r: T.WebGLRenderer, rect: DOMRect,
    view: 'figure' | 'portrait' | 'wire' | 'reference' | 'clay' | 'raw' | 'atlasPaint' | 'atlasWire',
    yaw = 0, tilt = 0, zoom = 1, useLens = false,
    inspection?: { center: Point; span: number },
    pan?: T.Vector2,
  ) {
    const { x, y, width, height } = rect;
    const aspect = width / height;
    const atlas = view === 'atlasPaint' || view === 'atlasWire';
    const wire = view === 'wire' || atlas;
    const portrait = view === 'portrait';
    const exact = !inspection && (view === 'reference' || (view === 'raw' && (!print || (!yaw && !tilt)))) && !tPose;
    const neutralView = tPose ? frame.neutral : undefined;
    const focus = neutralView ?? frame;
    const center = new T.Vector3(...(portrait ? focus.portrait : focus.center));
    if (exact && frame.angle && yaw === 0 && tilt === 0) [yaw, tilt] = frame.angle;
    if (name === 'Noa' && !exact && !portrait) center.y = 3.15;
    // Include the hand reaching toward the lens as it crosses into profile.
    const reach = name === 'Noa' && portrait && !tPose ? Math.sin(yaw) ** 2 : 0;
    if (reach) center.z += 0.58 * reach;
    if (name === 'Rin' && !exact && !tPose) {
      const level = 1 - T.MathUtils.smoothstep(tilt, 0, frame.angle![1]);
      center.y += level * (portrait ? 0.54 : 0.5);
    }
    let span = atlas ? 414 * 2.32 / 136 : exact ? frame.span : portrait ? Math.max(frame.portraitSpan ?? 2.7, ((frame.portraitSpan ? frame.portraitSpan * .77 : 1.99) + 0.4 * reach) / aspect)
      : Math.max(neutralView?.span ?? (isResident ? frame.span : name === 'Rin' ? 7.14 : 7.02), (neutralView?.width ?? (tPose ? 5.05 : frame.width)) / aspect);
    if (player?.extended && !inspection) {
      if (portrait) span *= space.portrait;
      else {
        center.y = space.y;
        span = Math.max(span, space.height, space.width / aspect);
      }
    }
    const axis = new T.Vector3(-Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
    const right = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const up = new T.Vector3().crossVectors(axis, right);
    const optics = !tPose && (exact || useLens) ? lens : undefined;
    let camera: T.OrthographicCamera | T.PerspectiveCamera = ortho;
    let dx = 0, dy = 0, distance = 16, focal = 16;
    // One off-axis lens for the entire matched figure, detail and cage.
    // On orbit the optical center tracks the profile from either side.
    if (optics) {
      const [cx, cy, depth, plane] = optics;
      camera = perspective;
      distance = depth;
      focal = depth - plane;
      const side = Math.sin(yaw) * Math.cos(tilt);
      dx = (cx - frame.center[2]) * side;
      dy = (cy - frame.center[1]) * side * side;
      if (portrait) {
        const delta = new T.Vector3(...frame.center).sub(center);
        dx += delta.dot(right);
        dy += delta.dot(up);
        center.addScaledVector(axis, delta.dot(axis));
      }
    }
    if ((print || frame.portraitSpan) && !portrait && !exact && !inspection) {
      let min = Infinity, max = -Infinity;
      const offset = center.dot(right), level = center.dot(up), origin = center.dot(axis);
      for (const p of silhouette(tPose)) {
        const k = focal / (distance + (optics ? origin - p.dot(axis) : 0));
        const x = dx + (p.dot(right) - offset - dx) * k;
        if (optics || isResident) span = Math.max(span, 2 * Math.abs(dy + (p.dot(up) - level - dy) * k) + .38);
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
      const shift = (min + max) / 2;
      center.addScaledVector(right, shift);
      if (optics) dx -= shift;
      // Use one scale for all neutral projections. A high tilt needs extra
      // headroom to keep the foot and the rear blade inside the viewport.
      span = Math.max(span, (max - min + .42) / aspect, print ? 7.05 + Math.abs(Math.sin(tilt)) * .92 : 0);
    }
    if (atlas) center.y = (399 - 207) * 2.32 / 136;
    if (portrait) {
      const baseline = isResident ? frame.portraitSpan! : 2.8;
      center.y -= Math.max(0, span - baseline) * 0.27;
      if (name === 'Noa') center.y = Math.max(center.y, 6.57 - span * 0.5);
    }
    if (inspection) {
      center.fromArray(inspection.center);
      span = inspection.span;
    }
    const half = span * 0.5 / zoom;
    center.addScaledVector(right, dx).addScaledVector(up, dy);
    camera.position.copy(axis).multiplyScalar(distance).add(center);
    camera.lookAt(center);
    // Shift the projection, keeping the matched lens and orbit pivot intact.
    const px = pan?.x ?? 0, py = pan?.y ?? 0;
    if (camera === perspective) {
      perspective.fov = 2 * Math.atan(half / focal) * T.MathUtils.RAD2DEG;
      perspective.setViewOffset(width, height, -dx * height / (2 * half) - px, dy * height / (2 * half) - py, width, height);
    } else {
      ortho.left = -(ortho.right = half * aspect);
      ortho.bottom = -(ortho.top = half);
      ortho.setViewOffset(width, height, -px, -py, width, height);
    }
    const pixels = name === 'Noa' && (view === 'reference' || view === 'figure');
    const finish = print && !wire && view !== 'raw' && view !== 'clay' ? (portrait ? print.portrait : print.figure) : null;
    if (finish) finish.begin(r, width, height, half * 2, camera);
    if (pixels) {
      const h = Math.min(1200, Math.round(half * 78 * Math.max(1, zoom)));
      target.setSize(Math.max(1, Math.round(h * aspect)), h);
      r.setRenderTarget(target);
    }
    function viewport() {
      r.setViewport(x, y, width, height);
      r.setScissor(x, y, width, height);
      r.setScissorTest(true);
    }
    if (!pixels && !finish) viewport();
    if (finish) r.setClearColor(0, 0);
    else r.setClearColor(wire && !atlas ? frame.paper : frame.background, 1);
    r.clear();
    scene.overrideMaterial = wire && view !== 'atlasPaint' ? paper : view === 'clay' ? clay : null;
    if (inspection && view === 'clay') {
      rake.position.copy(right).multiplyScalar(-4).addScaledVector(axis, 1.6).addScaledVector(up, 1);
      rake.visible = true;
      key.visible = fill.visible = rim.visible = false;
      ambient.intensity = .74;
      try {
        r.render(scene, camera);
      } finally {
        ambient.intensity = 2.02;
        key.visible = fill.visible = rim.visible = true;
        rake.visible = false;
      }
    } else r.render(scene, camera);
    if (wire) {
      // The dense meshes carry the original Blender loops on their own layer.
      // Yuki and the harbour cast use their animated triangles as the control surface.
      if (guides) camera.layers.set(1);
      scene.overrideMaterial = guides ? null : lines;
      r.render(scene, camera);
      camera.layers.set(0);
    }
    if (pixels || finish) {
      r.setRenderTarget(null);
      viewport();
      r.render(finish?.plate ?? plane, flat);
    }
    r.setScissorTest(false);
    r.setClearColor(0, 0);
  }
  function dispose() {
    print?.figure.dispose();
    print?.portrait.dispose();
    mixer.stopAllAction();
    mixer.uncacheRoot(group);
    for (const resource of [...geometries, ...textures, ...materials, paper, lines, ink, clay, target, plane.geometry, plane.material])
      resource.dispose();
    group.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
    });
  }
  const atlasImage = name === 'Yuki' ? [...textures][0]?.image : null;
  return { name, player, draw, animate, setPose, dispose, atlasImage, hasPose: !!arms, idleDuration: motion?.duration ?? 0, angle: frame.angle };
}
