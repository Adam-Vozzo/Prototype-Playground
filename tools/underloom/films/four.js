/**
 * The four of the dream, each from where one flies up to it and from close by. To see what is drawn, not how it is flown. Says what they weigh and take to make.
 *
 *   node tools/underloom/shot.mjs --area dream --script tools/underloom/films/four.js --film out/four --size 640x480
 */
const { deck } = await import('/src/prototypes/underloom/areas/dream/town.ts'),
  { air } = await import('/src/prototypes/underloom/look/air.ts'),
  spots = { dyer: [-38, 30, -4, 1.5], provost: [38, 30, -32, -1.35], reader: [40, 30, 22, -1.7], treadler: [-34, 29, 44, 2.1] };
document.querySelectorAll('.ul-fade').forEach((e) => (e.style.display = 'none'));
g.run(1 / 30);
for (const [who, [x, y, z, yaw]] of Object.entries(spots))
  for (const [name, far, up, side] of [['far', 46, 8, 8], ['near', 13, 4, -7]]) {
    const bell = new T.Vector3(x, y, z).add(deck),
      on = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
      across = new T.Vector3(on.z, 0, -on.x);
    air.uFogRange.value.set(24, 230);
    g.camera.position.copy(bell).addScaledVector(on, far).addScaledVector(across, side).add(new T.Vector3(0, up, 0));
    g.camera.lookAt(bell.clone().addScaledVector(on, -20).add(new T.Vector3(0, 2, 0)));
    g.camera.updateMatrixWorld();
    g.draw();
    await window.snapshot(`${who}-${name}`);
  }
const { giant } = await import('/src/prototypes/underloom/areas/dream/four.ts'),
  out = [],
  count = (o) => {
    let n = 0;
    o.traverse((e) => e.isMesh && (n += (e.geometry.index?.count ?? e.geometry.attributes.position.count) / 3));
    return Math.round(n);
  },
  all = count(g.scene);
for (const who of Object.keys(spots)) {
  const was = count(g.scene),
    t = performance.now();
  await giant(g.mason, who, deck.clone(), 0, async () => {});
  out.push(`${who}: ${count(g.scene) - was} triangles, ${(performance.now() - t).toFixed(0)} ms`);
}
return [`all there is: ${all} triangles`, ...out].join('\n');
