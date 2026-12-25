import * as T from 'three';
// Railway induction loops. The hollow centre is the valid scan volume.
export function makeGates(scene: T.Scene) {
  const track = new T.Group();
  scene.add(track);
  const v = new T.Vector3();
  const stops = ['Bobrek', 'Szombierki', 'Rozbark'];
  const loops = stops.map((name, i) => {
    const u = [0.14, 0.5, 0.86][i];
    const frame = new T.Group();
    track.add(frame);
    frame.position.set(32 * Math.sin(Math.PI * u) + [0.9, -1.8, 1.3][i], u * 10, -25 - u * 180);
    frame.rotation.y = -Math.atan(((32 * Math.PI) / 180) * Math.cos(u * Math.PI));
    const plate = document.createElement('canvas');
    plate.width = 512;
    plate.height = 512;
    const ctx = plate.getContext('2d')!;
    ctx.lineCap = 'butt';
    ctx.translate(256, 498);
    for (const [radius, color, width] of [
      [233, '#160f0a', 32],
      [239, '#c26a34', 4],
      [230, '#ffbb67', 5],
      [220, '#fff6d3', 3],
    ] as const) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, -Math.PI, 0);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    for (let j = 0; j < 60; j++) {
      ctx.rotate(-Math.PI / 60);
      ctx.fillStyle = j % 5 ? '#ff9349' : '#fffeda';
      ctx.fillRect(225, -1, 20, j % 5 ? 2 : 6);
    }
    ctx.rotate(Math.PI);
    ctx.fillStyle = '#1d160c';
    ctx.fillRect(-105, -267, 210, 53);
    ctx.fillStyle = '#ffebaa';
    ctx.textAlign = 'center';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('0' + (i + 1) + ' ' + name.toUpperCase(), 0, -232);
    const texture = new T.CanvasTexture(plate);
    texture.colorSpace = T.SRGBColorSpace;
    const seal = new T.Mesh(
      new T.PlaneGeometry(9, 9),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, transparent: true, depthWrite: false }),
    );
    seal.position.y = 4.22;
    frame.add(seal);
    const light = new T.Mesh(
      new T.TorusGeometry(3.92, 0.065, 5, 48, Math.PI),
      new T.MeshBasicMaterial({ color: 0xffe3b6 }),
    );
    frame.add(light);
    const bar = new T.Mesh(
      new T.PlaneGeometry(8, 0.27),
      new T.MeshBasicMaterial({ color: 0xff7833, side: T.DoubleSide }),
    );
    bar.rotation.x = -Math.PI / 2;
    bar.position.y = 0.12;
    frame.add(bar);
    return { name, frame, light, seal, bar, taken: false, stamp: 0 };
  });
  return {
    get count() {
      return loops.filter((l) => l.taken).length;
    },
    last: '',
    reset(retry: boolean) {
      track.visible = false;
      for (const l of loops) {
        if (!retry) l.taken = false;
        l.frame.visible = !l.taken;
        l.stamp = -10;
        l.seal.material.color.set(0xffffff);
        l.light.material.color.set(0xffe3b6);
      }
    },
    hide() {
      track.visible = false;
    },
    update(p: T.Vector3, riding: boolean, time: number) {
      track.visible = true;
      let collected = false;
      for (const l of loops) {
        l.frame.worldToLocal(v.copy(p));
        if (!l.taken && riding && Math.abs(v.z) < 1.25 && Math.hypot(v.x, v.y + 0.95) < 4.1) {
          l.taken = true;
          l.stamp = time;
          collected = true;
          this.last = l.name;
          l.seal.material.color.set(0x61ffff);
          l.light.material.color.set(0x77ffdd);
        }
        const fade = l.taken ? Math.min(1, (time - l.stamp) * 1.9) : 0;
        l.frame.visible = fade < 1;
        l.light.scale.setScalar(1 + fade * 0.29);
        l.seal.material.opacity = 1 - fade;
        l.bar.visible = !l.taken;
      }
      return collected;
    },
  };
}
