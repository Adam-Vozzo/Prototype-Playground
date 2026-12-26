import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './clerk.glb?url';

export async function clerk() {
  const root = (await new GLTFLoader().loadAsync(url)).scene;
  const head = root.getObjectByName('Wiktor')!;
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      const m = o.material as T.MeshStandardMaterial;
      if (m.map) {
        m.map.magFilter = T.NearestFilter;
        m.map.minFilter = T.NearestMipmapLinearFilter;
        m.map.needsUpdate = true;
      }
      // The ticket office has several close coloured lamps. Keep the nap of the
      // coat diffuse and let the brass and the eyes carry painted highlights.
      o.material = new T.MeshLambertMaterial({
        map: m.map,
        emissiveMap: m.map,
        emissive: new T.Color().setScalar(o.name === 'Wiktor' ? 0.24 : 0.15),
      });
      m.dispose();
    }
  });
  const coat = root.getObjectByName('Coat') as T.Mesh;
  const position = coat.geometry.getAttribute('position');
  const base = position.clone();
  const label = document.createElement('canvas');
  label.width = 384;
  label.height = 168;
  const ctx = label.getContext('2d')!;
  ctx.fillStyle = '#fae1a7';
  ctx.fillRect(0, 0, 384, 168);
  ctx.fillStyle = '#b32e13';
  ctx.fillRect(7, 7, 370, 42);
  ctx.fillStyle = '#ffebc0';
  ctx.font = 'bold 32px monospace';
  ctx.fillText(' BYTOM    05·00', 10, 39);
  ctx.fillStyle = '#111616';
  ctx.font = 'bold 66px serif';
  ctx.fillText('06', 15, 124);
  for (let i = 0; i < 32; i++) ctx.fillRect(100 + 6 * i, 60, (i % 4) + 1, 69);
  ctx.font = '19px monospace';
  ctx.fillText('SILESIA   /   NR  000719', 15, 154);
  for (let i = 0; i < 20; i++) ctx.fillRect(310, i * 9, 2, 5);
  ctx.beginPath();
  ctx.arc(345, 85, 14, 0, 2 * Math.PI);
  ctx.fill();
  const map = new T.CanvasTexture(label);
  map.colorSpace = T.SRGBColorSpace;
  const ticket = new T.Mesh(
    new T.PlaneGeometry(0.195, 0.085),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  ticket.rotation.set(0.48, Math.PI, -0.15, 'YXZ');
  root.add(ticket);
  const neck = head.position.clone();
  let last = -1;
  return {
    root,
    pose(t: number, _walk: number, mode: 'idle' | 'ride' | 'aim' | 'neutral' | 'dead') {
      const phase = mode === 'idle' ? t * 1.5 : 0;
      ticket.visible = mode !== 'neutral';
      if (mode === 'neutral') {
        for (let i = 0; i < base.count; i++) position.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i));
        position.needsUpdate = true;
        head.position.copy(neck);
        head.rotation.set(0, 0, 0);
        last = -1;
        return;
      }
      if (phase === last) return;
      last = phase;
      const lean = Math.sin(phase) * 0.017,
        offer = 0.5 - 0.5 * Math.cos(phase * 0.72);
      for (let i = 0; i < base.count; i++) {
        const x = base.getX(i),
          y = base.getY(i),
          z = base.getZ(i);
        const waist = T.MathUtils.smoothstep(y, 0.82, 1.52);
        const arm = T.MathUtils.smoothstep(-z, 0.33, 0.6) * T.MathUtils.smoothstep(x, 0.06, 0.125);
        // Move the two pinching pads and ticket with the same translation.
        // Fade the torso shear out before the glove so the paper stays in the grip.
        const shift = T.MathUtils.lerp(waist, 1, arm);
        position.setXYZ(
          i,
          x + shift * (lean + 0.034),
          y + arm * 0.036 * offer + T.MathUtils.lerp(waist * x * 0.074, 0.015, arm),
          z - shift * lean - arm * 0.045 * offer,
        );
      }
      position.needsUpdate = true;
      ticket.position.set(0.234 + lean, 1.409 + offer * 0.036, -0.72 - lean - 0.045 * offer);
      head.position.copy(neck);
      head.position.x += lean + 0.034;
      head.position.z -= lean;
      head.rotation.set(
        0.055 + Math.sin(phase + 0.3) * 0.05,
        Math.sin(phase * 0.5) * 0.13,
        -0.085 + Math.sin(phase) * 0.034,
      );
    },
  };
}
