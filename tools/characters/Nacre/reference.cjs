// Compare the editable quads and the posed glove with the supplied hand studies.
// Use Blender's original loops so no GLB triangulation diagonals enter the wire view.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const dir = 'characters.local/inputs/Nacre';
const blender = process.env.BLENDER || 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe';
const scene = process.argv[2] || path.join(__dirname, 'Nacre.blend');
const output = process.argv[3] || path.join(dir, 'inspection-reference.png');
const read = (name) => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, name), 'base64');
const python = `
import bpy,json
def glove(name,key):
    ob=bpy.data.objects[name]
    m=ob.data
    verts=[ob.matrix_world@v.co for v in m.shape_keys.key_blocks[key].data]
    return dict(points=[(p.x*240,p.z*240,-p.y*240) for p in verts],
                cells=[list(f.vertices) for f in m.polygons],
                edges=[list(e.vertices) for e in m.edges])
bpy.context.scene.frame_set(0)
print('HAND_DATA',json.dumps([glove('Opera glove.001',1),glove('Opera glove',0)]))
`;
const log = execFileSync(blender, ['--background', '--factory-startup', scene,
  '--python-exit-code', '1', '--python-expr', python], { encoding: 'utf8', maxBuffer: 8e6 });
const hands = JSON.parse(log.split('HAND_DATA ')[1].split('\n')[0]);

// Sample the two silhouettes at the same camera roll and scale used by
// the wire study. X runs along the middle metacarpal. The foreshortened
// transverse coordinate includes the palm's depth (camera tilt .335/.876).
// These are manual contour readings from hand-wire.png, in design points.
// The cuff hides part of the first outer sample, so omit that measurement.
function checkThumb({points, edges}) {
  const profile = points.map(([x,y,z]) => [x - 474, z - (.335/.876)*(y - 1101)]);
  const samples = [
    // across, wrist side, index side
    [24, null, 43.7], [28, 9.2, 39], [32, 12.4, 36.2], [36, 14.9, 34.7],
    [40, 17.7, 36.8], [44, 21.7, 41.4], [48, 28, 48.2],
  ];
  const deviations = [];
  for (const [r, heel, web] of samples) {
    const hits = [];
    for (const [i,j] of edges) {
      const [x,a] = profile[i], [y,b] = profile[j];
      if ((a < r) === (b < r)) continue;
      const t = x + (y - x) * (r - a) / (b - a);
      // Ignore the next finger if the section crosses its outline too.
      if (t > 0 && t < (r === 24 ? 46 : 57)) hits.push(t);
    }
    if (!hits.length) throw Error('Missing thumb section at ' + r);
    if (heel !== null) deviations.push(Math.abs(Math.min(...hits) - heel));
    deviations.push(Math.abs(Math.max(...hits) - web));
  }
  const peak = Math.max(...deviations);
  console.log('Thumb base and web,', deviations.length, 'contour samples. Mean / max error in design points',
              (deviations.reduce((a,b) => a + b, 0) / deviations.length).toFixed(2), peak.toFixed(2));
  if (!process.argv[2] && peak > 2) throw Error('Thumb attachment differs from the registered wireframe');
}

// Confirm that the two meshes shown from Blender really are the surfaces
// shipped in the viewer. Custom preview files can precede the full export.
async function checkExport() {
  const T = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const data = fs.readFileSync('src/prototypes/characters/Nacre.glb');
  const gltf = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '',
  );
  const mixer = new T.AnimationMixer(gltf.scene);
  for (const [i, [clip, name]] of [['TPose', 'Opera_glove001'], ['Idle', 'Opera_glove']].entries()) {
    mixer.stopAllAction();
    mixer.clipAction(T.AnimationClip.findByName(gltf.animations, clip)).reset().play();
    mixer.setTime(0);
    gltf.scene.updateMatrixWorld(true);
    const glove = gltf.scene.getObjectByName(name);
    const bins = new Map();
    for (let j = 0; j < glove.geometry.attributes.position.count; j++) {
      const p = glove.getVertexPosition(j, new T.Vector3()).applyMatrix4(glove.matrixWorld).multiplyScalar(240);
      const bucket = Math.floor(p.x);
      if (!bins.has(bucket)) bins.set(bucket, []);
      bins.get(bucket).push(p);
    }
    for (const xyz of hands[i].points) {
      const p = new T.Vector3(...xyz), x = Math.floor(p.x);
      if (![x, x - 1, x + 1].some(k => bins.get(k)?.some(q => p.distanceTo(q) < .002)))
        throw Error('Blender and GLB hand positions differ in ' + clip + ' at ' + xyz);
    }
    console.log(name, clip, hands[i].points.length, 'Blender positions matched the GLB');
  }
}

(async () => {
  checkThumb(hands[0]);
  if (!process.argv[2]) await checkExport();
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false, logLevel: 'silent',
    build: { write: false, lib: { entry: require.resolve('three').replace('three.cjs', 'three.module.js'),
      name: 'T', formats: ['iife'] } },
  });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({content: bundle.output[0].code});
    const png = await page.evaluate(async ([models, urls]) => {
      const w = 931, h = 852;
      const sheet = document.createElement('canvas');
      sheet.width = w * 2;
      sheet.height = h * 2;
      const ctx = sheet.getContext('2d');
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(w, h, false);
      const images = await Promise.all(urls.map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }));
      ctx.drawImage(images[0], 0, 0, w, h);
      ctx.drawImage(images[1], 170, 423, 700, 641, 0, h, w, h);
      const V = (x,y,z) => new T.Vector3(x,y,z);
      for (const [index, {points, cells, edges}] of models.entries()) {
        const wire = index === 0;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
        g.setIndex(cells.flatMap(([a,b,c,d]) => [a,b,c,a,c,d]));
        g.computeVertexNormals();
        const scene = new T.Scene();
        const surface = new T.MeshStandardMaterial({color: 0xd5d1f5, side: T.DoubleSide,
          roughness: .69, polygonOffset: wire, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
        scene.add(new T.Mesh(g, surface));
        if (wire) {
          const lines = new T.BufferGeometry();
          lines.setAttribute('position', g.getAttribute('position'));
          lines.setIndex(edges.flat());
          scene.add(new T.LineSegments(lines, new T.LineBasicMaterial({color:0x3a3550})));
        }
        // Register at the wrist and use one uniform scale. Apply the camera
        // rotation to all fingers together, including the thumb.
        const wrist = wire ? V(474,1101,0) : V(-220,749,101);
        const up = wire ? V(.346,.335,-.876).normalize() : V(.58,.82,.16).normalize();
        const side = wire ? V(.938,-.124,.324) : V(.84,-.43,.43);
        const axis = side.cross(up).normalize();
        const right = up.clone().cross(axis);
        const scale = wire ? 7.55 : 7;
        const target = wrist.clone().addScaledVector(right, (w/2-(wire ? 59 : 409))/scale)
          .addScaledVector(up, ((wire ? 452 : 75)-h/2)/scale);
        const camera = new T.OrthographicCamera(-w/(2*scale),w/(2*scale),h/(2*scale),-h/(2*scale),1,500);
        camera.position.copy(target).addScaledVector(axis,250);
        camera.up.copy(up);
        camera.lookAt(target);
        const light = new T.DirectionalLight(0xfffdff, 2.55);
        light.position.copy(axis).addScaledVector(right,-1.3).addScaledVector(up,.6);
        scene.add(light, new T.HemisphereLight(0xfffaff,0xaba6d7,1.65));
        renderer.setClearColor(wire ? 0x252935 : 0x151622);
        renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,w,index*h);
      }
      renderer.dispose();
      return sheet.toDataURL().split(',')[1];
    }, [hands, [read('hand-wire.png'), read('hand-relaxed.png')]]);
    fs.writeFileSync(output, Buffer.from(png, 'base64'));
  } finally {
    await browser.close();
  }
})();
