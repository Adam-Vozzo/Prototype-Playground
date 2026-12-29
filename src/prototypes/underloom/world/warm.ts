/**
 * Every shader the game can ask for, built before anybody has the controls, and kept.
 *
 * A browser that can't build shaders alongside the game (Firefox) stops dead the first time each new one is drawn, for
 * anything up to a few seconds. So one of each is made here and kept as long as the game is up, which keeps its program
 * through every room that comes and goes. Without parallel compilation all of them are drawn behind the loading screen.
 * With it the first place is warmed there, then one sample at a time on the title or in a scene. Whatever is left
 * goes behind a curtain the moment somebody is about to move. The list is what a tour of the game builds. A debug build says so when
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
import { strandMaterial } from '../fate/strand';
import { shade } from '../sim/goods/shade';
import { shards } from '../sim/goods/shards';
import { goodsSheet } from '../sim/goods/sheet';
import { glimMaterial } from '../fauna/rigs/glim';
import { shadowMaterial } from '../fauna/rigs/shears';
import { fanMaterial } from '../fauna/rigs/verger';
import { barsMaterial } from './regions/harness/sunlight';
import { glassMaterial } from './regions/moth/glass';
import { underMaterial } from '../bosses/under';
import { bronzeMaterial } from '../bosses/bronze';
import { fall } from './regions/dye/fall';
import { snow } from './regions/dye/snow';
import type { Room } from './types';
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
/** What a wall or a part is made of. A loaded model stores the same in fewer bytes, which builds nothing new. */
const baked = { position: f(3), normal: f(3), uv: f(2), color: f(3) };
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

  // The walls (areas/mason.ts, look/materials.ts): the plain one, and the one that cuts out, sways or gives way.
  add(tri(baked), worldMaterial(map));
  add(tri(baked), worldMaterial(map, { double: true }));

  // Things that move (look/materials.ts, Skin), with and without bones.
  const skin = new Skin();
  add(tri(baked), skin.material(map));
  out.push(skinned(tri({ ...baked, ...bones }), skin.material(map)));

  // The same again as the Lens shows them through walls (look/post.ts).
  add(tri(baked), ghostMaterial(skin.uniforms.uMark));
  out.push(skinned(tri({ ...baked, ...bones }), ghostMaterial(skin.uniforms.uMark)));

  // Flat colour: moths, drops, ropes and what the story hangs up.
  const flat = (o: T.MeshBasicMaterialParameters) => new T.MeshBasicMaterial(o),
    both = { side: T.DoubleSide };
  add(tri(baked), flat({}));
  add(tri(baked), flat(both));
  add(tri(baked), flat({ ...both, vertexColors: true }));
  add(tri(baked), flat({ ...both, transparent: true, depthWrite: false, fog: false }));
  add(tri(baked), flat({ ...both, map, transparent: true, depthWrite: false, fog: false }));
  // The one-sided sort of that, which the cloth in the Dyeworks lights up in.
  add(tri(baked), flat({ transparent: true, depthWrite: false, fog: false }));
  out.push(new T.InstancedMesh(tri(baked), flat({}), 1), new T.InstancedMesh(tri(baked), flat(both), 1));
  const holes = new T.InstancedMesh(tri(baked), flat(both), 1);
  holes.setColorAt(0, new T.Color());
  out.push(holes);
  // Whether there are normals to read is part of what gets built, even for a colour that never looks at them.
  add(tri({ position: f(3) }), flat(both));
  out.push(new T.InstancedMesh(tri({ position: f(3) }), flat(both), 1));

  // Water, weather and light.
  add(tri(baked), waterSheet(tri(baked), new T.Color(), {}).material);
  out.push(falling('lint', at, far, { n: 1 }).mesh);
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
  const state = tri({ ...baked, color: f(4), state: f(3) }); // a model's own colours have four numbers
  out.push(new T.InstancedMesh(state, glimMaterial({ map: { value: map } }), 1));
  add(tri(baked), shadowMaterial(map));
  add(tri({ position: f(3), aFar: f(1) }), fanMaterial(new T.Color()));
  add(tri({ position: f(3), aFrom: f(4), aSize: f(3) }), barsMaterial({ value: 1 }));
  add(tri({ position: f(3), normal: f(3), lip: f(1) }), glassMaterial());
  add(tri(baked), clothMaterial(map, { value: 0 }));
  add(tri({ position: f(3), flat2: f(2) }), underMaterial());
  add(tri(baked), bronzeMaterial(new Skin(), map));
  // The Thread of Fate, which nobody has until long after the loading is over.
  add(tri({ position: f(3), aDir: f(3), aPly: f(3), aWas: f(3) }), strandMaterial());
  // Falls and snow in the Dyeworks. They only ask a room where its points are and what to hang from.
  const nowhere = { p: (x: number, y: number, z: number) => new T.Vector3(x, y, z), m: { group: new T.Group() } } as unknown as Room;
  out.push(fall(nowhere, [[0, 1, 0], [0, 0, 0]], [1, 0, 0], { color: 0, light: 0 }), snow(nowhere, [0, 0, 0], { wide: 1, top: 1, low: 0, n: 1 }));
  return out;
}

/** Say so when a program is built from here on, and which: its switches and the first thing its vertex shader does. */
function watch(game: Loom) {
  const { renderer } = game,
    gl = renderer.getContext(),
    list = renderer.info.programs;
  // Nothing is ever built where there is no card: tools/underloom/walk-node.mjs has only a pretend one.
  if (!list) return;
  const push = list.push;
  list.push = (...made) => {
    for (const program of made) {
      const source = gl.getShaderSource((program as unknown as { vertexShader: WebGLShader }).vertexShader) ?? '',
        switches = source.match(/^#define (CUT|HAS_NORMAL|OPAQUE|DOUBLE_SIDED|FLIP_SIDED|USE_\w+)\b/gm),
        does = source.slice(source.lastIndexOf('void main')).replace(/\s+/g, ' ').slice(0, 140);
      console.warn(`underloom: a shader was built after loading (${switches?.map((d) => d.slice(8)).join(' ') ?? ''} | ${does}). Make a sample of it in world/warm.ts.`);
    }
    return push.apply(list, made);
  };
}

export interface Warm {
  /** Behind the loading screen: what is in the place now. */
  place(): Promise<void>;
  /** Once a frame: one more if nobody would feel it, and all of them at once, curtained, if somebody is about to move. */
  update(): void;
}

export async function warmShaders(game: Loom): Promise<Warm> {
  const { renderer, camera, scene } = game,
    vistas = await import('./vistas'),
    all = [...samples(game), ...vistas.samples().group.children].flatMap((o) => (o instanceof T.Group ? o.children : [o])),
    // What the game draws into (look/post.ts): a shader built for the screen converts its colours differently.
    tiny = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }),
    stage = new T.Scene(),
    eye = new T.PerspectiveCamera();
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
  /** Asking what a program takes waits until it is built. */
  const ask = (program: { getUniforms(): unknown; getAttributes(): unknown }) => (program.getUniforms(), program.getAttributes());

  let since = performance.now(),
    done = 0,
    pending = false,
    frame = 0;
  const breathe = async (share: number) => {
    if (performance.now() - since < 40) return;
    game.onProgress?.('Setting the dyes…', share);
    await new Promise((r) => setTimeout(r));
    since = performance.now();
  };
  // Drawn once each, out of sight: some drivers leave part of the work until then.
  const queue: (() => void)[] = all.map((o) => () => {
    o.traverse((c) => (c.frustumCulled = false));
    stage.add(o);
    renderer.setRenderTarget(tiny);
    renderer.render(stage, eye);
    renderer.setRenderTarget(null);
    stage.remove(o);
  });
  queue.push(
    // The map draws itself once, which waits for everything asked for so far: so it is last but for the sweep.
    () => game.ui.warm?.(renderer),
    () => {
      for (const program of renderer.info.programs ?? []) ask(program);
      if (import.meta.env.DEV || new URLSearchParams(location.hash.split('?')[1] ?? '').has('debug')) watch(game);
    },
  );
  const of = queue.length;
  const next = () => {
    queue.shift()?.();
    done++;
  };
  async function rest() {
    while (queue.length && !game.signal.aborted) {
      next();
      await breathe(0.9 + (0.09 * done) / of);
    }
  }

  return {
    async place() {
      renderer.setRenderTarget(tiny);
      renderer.compile(scene, camera);
      game.post.warm();
      const here = [...(renderer.info.programs ?? [])];
      // A browser that builds alongside the game can be asked for everything now, and waits for none of it.
      renderer.setRenderTarget(tiny);
      const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
      if (parallel) for (const o of all) renderer.compile(o, camera, scene);
      renderer.setRenderTarget(null);
      for (const program of here) {
        if (game.signal.aborted) return;
        ask(program);
        await breathe(0.9);
      }
      // In a new game the dream has no props. Painting every tile on the first piece of
      // lint would stall the transition into the Heap.
      if (!parallel && !game.signal.aborted && game.area.id === 'dream') {
        const props = goodsSheet();
        renderer.initTexture(props);
        game.signal.addEventListener('abort', () => props.dispose(), { once: true });
      }
      // On Firefox a single first draw can wait 400 ms for its program log. Even a
      // sample every third frame stops the animated title and the opening scene.
      // A direct link skips the title altogether.
      if (!parallel || !game.ui.standing) await rest();
    },
    update() {
      if (!queue.length || pending) return;
      const { ui, director } = game;
      // A scripted moment has the camera and nobody has the hero, so it will do as well as a curtain.
      if (ui.calm || director?.on) {
        // A frame or two between, so that whatever is on the screen still moves.
        if (++frame % 3 === 0) next();
      } else if (!ui.busy) {
        pending = true;
        void ui.fade(rest, 0.2).finally(() => (pending = false));
      }
    },
  };
}
