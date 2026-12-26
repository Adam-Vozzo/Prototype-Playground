/**
 * Every shader the game can ask for, built behind the loading screen, as the far view's are (world/stream.ts).
 *
 * A browser that can't build shaders alongside the game (Firefox) stops dead the first time each new one is drawn, for
 * anything up to a few seconds. So one of each is made here and kept as long as the game is up, which keeps its program
 * through every room that comes and goes. The list is what a tour of the game builds. A debug build says so when
 * something is built later than this: the mend is a sample of it here.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import { waterSheet } from '../look/water';
import { falling, ripples, splashes, steam } from '../look/weather';
import { glow, shaft } from '../look/glow';
import { farCard } from '../look/horizon';
import { Skin, worldMaterial } from '../look/materials';
import { ghostMaterial } from '../look/post';
import { blobShadow } from '../player/hero/shadow';
import { shade } from '../sim/goods/shade';
import { shards } from '../sim/goods/shards';
import { glimMaterial } from '../fauna/rigs/glim';
import { shadowMaterial } from '../fauna/rigs/shears';
import { fanMaterial } from '../fauna/rigs/verger';
import { barsMaterial } from './regions/harness/sunlight';
import { clothMaterial } from '../story/scenes/outside';

/** How an attribute is stored: what it is made of, numbers to a corner, and whether whole numbers count as fractions. */
type Kind = [new (n: number) => T.TypedArray, number, boolean?];
const f = (size: number): Kind => [Float32Array, size];
const unit = (of: Kind[0], size: number): Kind => [of, size, true];

/** One triangle with these attributes. */
function tri(attributes: Record<string, Kind>) {
  const g = new T.BufferGeometry();
  for (const [name, [Store, size, normalized]] of Object.entries(attributes)) g.setAttribute(name, new T.BufferAttribute(new Store(3 * size), size, normalized));
  return g;
}
/** What mason.ts bakes, and what a loaded model is made of. */
const baked = { position: f(3), normal: f(3), uv: f(2), color: f(3) };
const model = { position: f(3), normal: unit(Int8Array, 3), uv: unit(Uint16Array, 2), color: unit(Uint8Array, 4) };
const bones = { skinIndex: [Uint8Array, 4] as Kind, skinWeight: unit(Uint8Array, 4) };

function skinned(geometry: T.BufferGeometry, material: T.Material) {
  const mesh = new T.SkinnedMesh(geometry, material);
  mesh.bind(new T.Skeleton([new T.Bone()]));
  return mesh;
}

function samples(game: Loom): T.Object3D[] {
  const out: T.Object3D[] = [],
    add = (geometry: T.BufferGeometry, material: T.Material) => out.push(new T.Mesh(geometry, material)),
    at = new T.Vector3(),
    far = new T.Vector3(1, 1, 1);
  const map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  map.needsUpdate = true;

  // The walls (areas/mason.ts): painted or plain, one-sided or cut out, swaying, and whether it gives way to the camera.
  for (const [painted, double, sway, thin] of [
    [0, 0, 0, 0],
    [0, 0, 0, 1],
    [0, 1, 0, 0],
    [0, 1, 0, 1],
    [1, 0, 0, 0],
    [1, 0, 0, 1],
    [1, 1, 0, 0],
    [1, 1, 0, 1],
    [1, 1, 1, 1],
  ])
    add(tri(thin ? { ...baked, thin: f(1) } : baked), worldMaterial(painted ? map : null, { double: !!double, sway: !!sway, thin: !!thin }));

  // Things that move (look/materials.ts, Skin): parts built in code, and loaded models with and without bones.
  const skin = new Skin();
  for (const painted of [map, null])
    for (const double of [true, false]) add(tri(baked), skin.material(painted, { double }));
  add(tri(model), skin.material(map));
  add(tri({ ...baked, color: f(4) }), skin.material(map));
  // A moving part can be made with nothing in it for one of its textures, and that builds a program of its own too.
  add(new T.BufferGeometry(), skin.material(map));
  out.push(skinned(tri({ ...model, ...bones }), skin.material(map)), skinned(tri({ ...baked, ...bones }), skin.material(map)));

  // The same again as the Lens shows them through walls (look/post.ts).
  const ghost = () => ghostMaterial(skin.uniforms.uMark);
  add(tri(baked), ghost());
  add(tri(model), ghost());
  out.push(skinned(tri({ ...model, ...bones }), ghost()), skinned(tri({ ...baked, ...bones }), ghost()));

  // Flat colour: moths, drops, ropes and what the story hangs up.
  const flat = (o: T.MeshBasicMaterialParameters) => new T.MeshBasicMaterial(o),
    both = { side: T.DoubleSide };
  add(tri(baked), flat({}));
  add(tri(baked), flat(both));
  add(tri(baked), flat({ ...both, vertexColors: true }));
  add(tri(baked), flat({ ...both, transparent: true, depthWrite: false, fog: false }));
  out.push(new T.InstancedMesh(tri(baked), flat({}), 1), new T.InstancedMesh(tri(baked), flat(both), 1));
  // Whether there are normals to read is part of what gets built, even for a colour that never looks at them.
  add(tri({ position: f(3) }), flat(both));
  out.push(new T.InstancedMesh(tri({ position: f(3) }), flat(both), 1));

  // Water, weather and light.
  add(tri(baked), waterSheet(tri(baked), new T.Color(), {}).material);
  for (const sort of ['lint', 'dust', 'rain', 'threads'] as const) out.push(falling(sort, at, far, { n: 1 }).mesh);
  out.push(splashes(at, 1, 1, { n: 1 }).mesh, steam(at, { n: 1 }).mesh, ripples(at, 1, 1).mesh);
  out.push(glow(at, 0xffffff, 1), shaft(at, far, 1, 1, 0xffffff));
  out.push(farCard({ at, width: 1, height: 1, color: 0xffffff, px: 4 }, () => {}));
  const under = new T.Group();
  blobShadow(under);
  out.push(under);
  // There is one of each of these for the whole game, and they are in the scene from the moment they are made.
  shade(game, 1);
  shards(game);

  // What particular animals and places bring with them.
  const state = tri({ ...model, state: f(3) });
  out.push(new T.InstancedMesh(state, glimMaterial({ map: { value: map } }), 1));
  add(tri(baked), shadowMaterial(map));
  add(tri({ position: f(3), aFar: f(1) }), fanMaterial(new T.Color()));
  add(tri({ position: f(3), aFrom: f(4), aSize: f(3) }), barsMaterial({ value: 1 }));
  add(tri(baked), clothMaterial(map, { value: 0 }));
  return out;
}

/** Say so when a program is built from here on, and which: its switches and the first thing its vertex shader does. */
function watch(game: Loom) {
  const { renderer } = game,
    gl = renderer.getContext(),
    list = renderer.info.programs!,
    push = list.push;
  list.push = (...made) => {
    for (const program of made) {
      const source = gl.getShaderSource((program as unknown as { vertexShader: WebGLShader }).vertexShader) ?? '',
        switches = source.match(/^#define (MAP|HOLES|THIN|SWAY|GLOW|SHAPE \d|DOUBLE_SIDED|FLIP_SIDED|USE_\w+)\b/gm),
        does = source.slice(source.lastIndexOf('void main')).replace(/\s+/g, ' ').slice(0, 140);
      console.warn(`underloom: a shader was built after loading (${switches?.map((d) => d.slice(8)).join(' ') ?? ''} | ${does}). Make a sample of it in world/warm.ts.`);
    }
    return push.apply(list, made);
  };
}

/**
 * Starts them all building, which a browser that can may get on with while the place is made. The returned function
 * waits for the last of them: call it before the loading screen goes.
 */
export async function warmShaders(game: Loom): Promise<() => Promise<void>> {
  const { renderer, camera, scene } = game,
    vistas = await import('./vistas'),
    view = vistas.samples(),
    all = [...samples(game), view.group],
    // What the game draws into (look/post.ts): a shader built for the screen converts its colours differently.
    tiny = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }),
    stage = new T.Scene(),
    eye = new T.PerspectiveCamera();
  renderer.setRenderTarget(tiny);
  for (const o of all) renderer.compile(o, camera, scene);
  renderer.compile(scene, camera);
  renderer.setRenderTarget(null);
  game.post.warm();
  game.signal.addEventListener(
    'abort',
    () => {
      tiny.dispose();
      for (const o of all)
        o.traverse((c) => {
          const mesh = c as T.Mesh;
          mesh.geometry?.dispose();
          (mesh.material as T.Material | undefined)?.dispose();
        });
    },
    { once: true },
  );

  return async () => {
    let since = performance.now();
    const breathe = async (done: number) => {
      if (performance.now() - since < 40) return;
      game.onProgress?.('Setting the dyes…', done);
      await new Promise((r) => setTimeout(r));
      since = performance.now();
    };
    // The map draws itself once, which waits for everything asked for so far: not before the place has been made.
    game.ui.warm?.(renderer);
    // Drawn once each, out of sight: some drivers leave part of the work until then.
    for (const [i, o] of all.entries()) {
      if (game.signal.aborted) return;
      for (const c of [o, ...o.children]) c.frustumCulled = false;
      stage.add(o);
      renderer.setRenderTarget(tiny);
      renderer.render(stage, eye);
      renderer.setRenderTarget(null);
      stage.remove(o);
      await breathe(0.9 + (0.08 * i) / all.length);
    }
    // And the rest, which are only in the game's own scene: asking what they take waits until they are built.
    for (const program of renderer.info.programs ?? []) {
      if (game.signal.aborted) return;
      program.getUniforms();
      program.getAttributes();
      await breathe(0.99);
    }
    if (import.meta.env.DEV || new URLSearchParams(location.hash.split('?')[1] ?? '').has('debug')) watch(game);
  };
}
