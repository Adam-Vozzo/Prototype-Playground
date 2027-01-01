import * as T from 'three';
import { randomStream } from '../../route.ts';
import type { RidgeAir, RidgeView } from '../air.ts';
import { sky } from './sky.ts';
import { bay } from './bay.ts';
import { coast, prepareCoast } from './coast.ts';
import { ferry } from './ferry.ts';
import clouds from './clouds.webp?url';

let decoded: HTMLImageElement | undefined;
let loading: Promise<void> | undefined;
let noise: Uint8Array | undefined;

function facets() {
  if (noise) return noise;
  const bytes = new Uint8Array(256*256*4);
  const rand = randomStream(29313);
  for (let i=0; i<bytes.length; i++) bytes[i] = rand()*256;
  return noise = bytes;
}

export function prepareHorizon(): Promise<void> {
  if (loading) return loading;
  const image = new Image();
  image.src = clouds;
  prepareCoast();
  facets();
  // The clear sky also works without the optical map.
  return loading = image.decode().then(() => { decoded = image; }).catch(() => {
    loading = undefined;
  });
}

export function createHorizon(scene: T.Scene, air: RidgeAir) {
  const fast = { value: 0 };
  const sheet: T.Texture = decoded ? new T.Texture(decoded)
    : new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
  sheet.name = 'Nami / cloud optical depth';
  sheet.needsUpdate = true;
  const grain = new T.DataTexture(facets(),256,256);
  grain.name = 'Nami / facets';
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  const uniforms = { ...air.u, fast, sheet: { value: sheet }, grain: { value: grain } };
  const islands = coast(uniforms);
  const crossing = ferry(uniforms);
  const objects = [sky(uniforms), bay(uniforms), islands.mesh, crossing];
  objects.forEach((mesh, i) => {
    // Render against opaque depth, before the game's transparent glows.
    mesh.renderOrder = 950 + i;
    mesh.frustumCulled = false;
    scene.add(mesh);
  });
  return {
    // Borrowed by the car glass. The horizon owns and releases this texture.
    sheet,
    update(view: RidgeView, _camera: T.PerspectiveCamera) {
      fast.value = view.quality === 0 ? 1 : 0;
      islands.select(view.quality === 0);
      crossing.visible = view.quality > 0 && view.seconds < 344;
    },
    dispose() {
      for (const mesh of objects) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sheet.dispose();
      grain.dispose();
    },
  };
}

