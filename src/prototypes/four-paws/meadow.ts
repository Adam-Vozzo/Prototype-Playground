import * as T from 'three';
import { makeFurniture } from './furniture';
import { makeGarden } from './garden';
import { dryStones, ground, mudHill, rocks } from './hillside';
import { lawn } from './lawn';
import { makeStonework } from './stonework';

export function makeHillside() {
  const root = new T.Group();
  let seed = 1421;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const turf = lawn(root, random);
  for (const rock of rocks) turf.spot(rock.x, rock.z, rock.rx * 1.52, rock.rz * 1.4, '#1346589f');
  for (const s of dryStones) turf.spot(s.x, s.z, s.rx * 1.7, s.rz * 1.48, '#2f0d1ce8');
  turf.mesh();
  root.add(makeGarden(ground), makeFurniture(), makeStonework());
  return root;
}

// A short spray of wet earth trails the paws during a skid, even when
// landing guides are off. One small batch, invisible on dry ground.
export function makeMudSpray() {
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1), new T.MeshLambertMaterial(), 32);
  const matrix = new T.Matrix4();
  drops.frustumCulled = false;
  drops.visible = false;
  for (let i = 0; i < drops.count; i++) {
    drops.setColorAt(i, new T.Color([0x663727, 0xb66941, 0x82402b][i % 3]));
  }
  function update(time: number, feet: readonly T.Vector3[]) {
    drops.visible = time > 0;
    if (!drops.visible) return;
    for (let i = 0; i < drops.count; i++) {
      const paw = feet[i % 4];
      const age = (time * 2.7 + i * 0.38197) % 1;
      const x = paw.x + age * (0.93 + 0.34 * Math.cos(i));
      const z = paw.z + age * 0.54 * Math.sin(i * 2.36);
      const y = ground(x, z) + 1.46 * age * (1 - age);
      const r = x < mudHill.start || x > mudHill.crest ? 0 : (0.073 + 0.026 * Math.sin(i)) * (1 - age);
      drops.setMatrixAt(i, matrix.makeScale(r, r * 1.3, r).setPosition(x, y, z));
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  return { drops, update };
}
