import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import {
  center,
  districts,
  finale,
  finish,
  height,
  track,
  forks,
  stations,
} from '../src/prototypes/spillway/course.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';
import { boostPads } from '../src/prototypes/spillway/boosts.ts';

// Fixed regression poses for reported defects. Coordinates are in game
// metres relative to the local course, after all generated street offsets.
// Each family has an approach or context view and an unforgiving second angle.
export const details = {
  1: {
    nursery: [-5, 1, -0.18, -2.9],
    nurserySide: [-7, -1.53, -0.17, 2.54],
    corner: [552, -13, 0.57, 2.37, -0.7],
    bearing: [548, -8, 0.97, 2.13, -0.4],
    otherBearing: [552, 12, 0.72, -2.55, -1],
    archSide: [149, 6, 0.63, 0.86],
    archReturn: [146, 12, 0.73, -0.89],
    guide: [536.92, 4.88, 0.32, 0.64, 0.56],
    intake: [9.65, 0, -0.43, 0],
    inlet: [16.6, 4.8, 0.22, -1.57],
    collar: [14.64, 3.03, 0.86, -1.16],
    skirt: [16.6, 3.74, -1.17, -1.57],
    weir: [51, -16, 0.32, -1.03, 0],
    weirClose: [55, -20, 0.13, -1.1, 0],
    weirEdge: [55.17, -20, 0.13, -1.1, 0],
    winch: [45.76, -4.07, 0.45, -0.3, 0.63],
    drum: [46.85, -4.39, 0.22, -0.13, 1.72],
    reverse: [50.1, 4.13, 0.23, 2.88, 1.44],
    basin: [24.31, 11.02, -0.58, -0.87, -0.84],
    tap: [24.59, 11.12, -0.63, -1.43, -0.79],
    door: [197.24, 15.17, -0.2, 1.48, 0.15],
    lever: [197.87, 17.25, -0.47, 2.1, 0.02],
    mail: [90.88, 13.55, -0.49, 1.57],
    entry: [90.52, 13.88, -0.47, 1.06],
    opposite: [90.97, -14.04, -0.48, -1.57],
    block: [81, 1, -0.11, 0],
    delivery: [91, -1, 0.01, -0.23],
    posts: [98.52, 6.04, -0.34, 1.47, 1.08],
    loading: [95, 3.2, 0.06, 0.55],
    dockBuffer: [95.83, 3.36, -0.32, -0.46, -0.46],
    intakePanel: [99.19, 6.36, -0.52, 0.32, 1.09],
    intakeLouvres: [99.17, 5.14, -0.47, -0.52, 1.09],
    pipes: [98.42, -12, -0.46, 0.19],
    alley: [96, -12, 0, 0],
    slot: [107, -3, 0, 1.31],
    laundry: [93, -4, 0.27, -1.19],
    cut: [110, 3, -0.26, -0.39, 3.2],
    return: [114, 12, -0.26, 0],
    plot: [111, 4, -0.12, 0.79, 2.28],
    sill: [113, 3, 0.02, 0, 2.28],
    sash: [94.35, -3.3, 0, 0, 4.75],
    reveal: [94.75, -1.42, 0, -0.82, 4.75],
    wallStart: [216, -1, -0.08, -0.79],
    wallEnd: [219, 2, -0.17, -0.45],
    wallReturn: [407, -1, -0.1, 0.65],
  },
};

// Evaluate after generate(). Keep the required views separate from the cameras
// so deleting a bad angle by accident cannot silently remove its obligation.
const bridgeViews = ['exit', 'latch', 'return', 'cafe', 'handle', 'corner', 'serving'];
// Test the projected hardware against the actual capture camera. This checks
// framing only. An obstruction in front still needs a human to spot it.
export function checkAim(name, points, projection) {
  const camera = new Matrix4().fromArray(projection);
  for (const world of points) {
    const p = new Vector3(...world).applyMatrix4(camera);
    assert(
      Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.96 && Math.abs(p.z) < 1,
      'Camera misses ' + name + ' near ' + world.join(', '),
    );
  }
}
export function surveyViews(includeContext = false, targets = {}) {
  const views = {};
  const terraces = neighbourhood();
  const bridges = terraces.filter((t) => t.transfer);
  assert.equal(bridges.length, districts.filter((z) => z.kind === 'roofs').length, 'Quay missing from survey');
  const pose = (d, x, y, pitch, yaw) => {
    const s = track(d);
    return [d, x - center(s, d), pitch, yaw, y - height(s, d)];
  };
  if (includeContext)
    for (const [i, pad] of boostPads().entries()) {
      const { d, x, y, dy, depth } = pad;
      const key = 'boost-' + pad.route + i;
      views[key] = pose(d - 4, x, y - dy * 4, -0.31 + Math.atan(dy), 0);
      views[key + '-seat'] = pose(d + 0.12, x - 0.45, y + dy * 0.12, -1.06, 0.32, -0.72);
      views[key + '-back'] = pose(d + depth + 1.1, x, y + dy * (depth + 1.1), -0.74 - Math.atan(dy) * 0.5, Math.PI);
      targets[key] = [[x, y + dy * depth / 2, -d - depth / 2]];
    }
  for (const [i, run] of bridges.entries()) {
    const landing = terraces.find(
      (t) => t.side === run.side && Math.abs(t.d - run.d - run.depth - run.transfer) < 1e-5,
    );
    assert(landing, 'Unpaired bridge landing');
    const axis = track(run.d + 0.3),
      d = axis.end,
      side = run.side;
    const y = landing.y + landing.dy * (d + 13.85 - landing.d) - 2.18;
    const local = (u, v, pitch, yaw, rise = 0) => pose(d + v, axis.x + side * u, y + rise, pitch, side * yaw);
    const from = axis.start + 17 - d;
    const point = (u, v, h) => [axis.x + side * u, y + h, -d - v];
    const key = 'bridge' + i + '-';
    targets[key + 'exit'] = [
      point(31.57, from + 0.17, 1.04),
      point(34.37, from + 0.17, 1.04),
      point(32.97, from + 0.15, 0.03),
      point(32.97, from + 0.24, 2.4),
    ];
    targets[key + 'latch'] = [point(33.087, from + 0.17, 1.035), point(33.865, from + 0.17, 1.035)];
    targets[key + 'return'] = [point(32.97, 6.49, 0.55)];
    targets[key + 'corner'] = [point(34.37, 6.49, 1.04)];
    targets[key + 'cafe'] = [point(37.95, 8.74, 1.4), point(37.95, 9.02, 0.91)];
    targets[key + 'handle'] = targets[key + 'cafe'];
    targets[key + 'serving'] = [point(37.74, 11.01, 1.084)];
    const pair = {
      exit: local(32.97, from + 2.55, -0.15, Math.PI),
      latch: local(33.99, from + 1.18, -0.42, Math.atan2(-0.55, -1.04)),
      return: local(32.97, from + 0.83, -0.11, 0.062),
      cafe: local(35.68, 8.89, -0.17, Math.PI / 2),
      handle: local(37.26, 8.38, -0.46, 1.0),
      corner: local(32.97, 4.9, -0.16, 0.3),
      serving: local(35.98, 10.66, -0.16, 1.1),
    };
    if (includeContext)
      Object.assign(pair, {
        kiosk: local(35.6, 14.2, -0.1, Math.PI / 2),
        canal: local(17.34, 0.18, -0.43, 0.98),
        chairs: local(33.73, 6.67, -0.47, 0.005),
        table: local(33.85, 10.25, -0.77, -0.08),
        feet: local(33.85, 10.25, -0.18, -0.08, -1.02),
        seating: local(31.29, 12.67, -0.39, 2.14),
        promenade: local(11, -1.3, -0.15, 0.34, 2.18),
        transferRun: local(12, -12, -0.19, 0, 2.18),
      });
    for (const [name, p] of Object.entries(pair)) views['bridge' + i + '-' + name] = p;
  }
  return views;
}
export function checkSurvey(captured) {
  const names = new Set(captured);
  for (const [i] of districts.filter((z) => z.kind === 'roofs').entries())
    for (const angle of bridgeViews)
      assert(names.has('bridge' + i + '-' + angle), 'Missing bridge ' + i + ' ' + angle);
}
export function districtViews(solids) {
  const zone = districts.at(-1),
    run = track(zone.start + 1);
  const views = {
    opening: [0],
    [finale + '-approach']: [zone.start + 1, 0, -0.2, Math.atan(run.dx)],
    [finale + '-arrival']: [finish - 17, 0.3, -0.04, 0],
    [finale + '-reverse']: [finish + 4, -4, 0.08, 2.88],
  };
  if (finale === 'locks') {
    views.lockLaunch = [run.end - 7.15, 0, -0.44, Math.atan(run.dx)];
    views.lockBearing = [finish + 4.07, 9.7, 0.113, 0.87, 6.19];
    views.lockLanding = [finish + 8.17, 8.8, -0.14, 1.8, 8.9];
  } else if (finale === 'pier') {
    views.clevis = [finish - 3.6, -8, 0.975, -0.94];
    views.mastFoot = [finish - 3.85, -8.84, -0.89, -0.64];
  } else if (finale === 'garden') {
    views.joist = [finish - 4.71, 7.53, 0.966, 0.6];
    views.pergola = [finish - 2.6, -2, 0.25, 0.24];
  }
  const balcony = solids.find((s) => s.width === 2.25 && s.height === 0.45);
  if (balcony) {
    const { x, y, depth, d } = balcony,
      side = Math.sign(x),
      door = d - 0.92 + (depth + 1.48) * 0.58;
    function look(from, offset, aim, tilt) {
      const at = door + offset,
        road = track(at);
      return [
        at,
        x - side * from - center(road, at),
        tilt,
        Math.atan2(side * from, aim - offset),
        y - height(road, at),
      ];
    }
    views.towerDoor = look(2.37, 0.38, 0, -0.145);
    views.towerLever = look(0.58, -0.79, -0.36, -0.52);
    views.towerReverse = look(0.58, 1.85 - (depth + 1.48) * 0.58, 0, -0.1);
  }
  if (stations.length) {
    const { ramp, floor, side } = stations[0];
    views.station = [ramp.start, 0, -0.16, -side * 0.24];
    views.concourse = [floor.start + 1, -side * 6.9, -0.16, 0, ramp.y - 1.2 - floor.y];
  }
  if (forks.length) {
    const { entry, run, shortcut, side } = forks[0];
    views.fork = [entry.start + 0.3, 0, -0.18, 0];
    const a = run.start + 3.8,
      b = run.end - 8.5;
    views.crossingDeck = [
      a,
      -side * 4.06,
      -0.33,
      Math.atan2(center(shortcut[0], b) - center(run, a) + 8.64 * side, b - a),
      1.67,
    ];
  }
  return views;
}

// The report is local and always opens with a fresh review. The runner
// records only views it captured this time, never stale files in the folder.
export function reviewSheet(shots) {
  const list = shots
    .map(
      ({ file, pose }) => `<figure>
    <a href="${file}" target="_blank"><img loading="lazy" src="${file}" alt="${file}"></a>
    <figcaption>${file.replace('.jpg', '')} · ${pose.map((x) => +x.toFixed(3)).join(' / ')}</figcaption>
    <label>Finding <select><option>Unreviewed</option><option>Rework</option><option>Checked</option></select></label>
    <input aria-label="Observation for ${file}" placeholder="Weakest detail or evidence">
  </figure>`,
    )
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>Spillway visual review</title>
  <style>
    body{font:15px system-ui;background:#162023;color:#edf2ed;margin:0 1.5em}
    header{position:sticky;top:0;background:#162023;padding:1em 0;z-index:1}
    main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:2em 1em}
    figure{margin:0} figcaption{margin:.6em 0} img{display:block;width:100%;aspect-ratio:1.6}
    .mono img{filter:grayscale(1)} button,select,input{padding:.45em}input{width:52%}
    figure:has(select option:nth-child(2):checked){outline:2px solid coral}
  </style><header><b>Spillway</b> · <output></output>
  <button id="gray">Toggle greyscale</button> <button id="log">Save findings</button>
  <p>Open at full size. Trace the support, connection and working parts. Compare the reverse or underside with the reference. Return to the course and try one angle outside this set.</p>
  </header><main>${list}</main>
  <script>
  const items=[...document.querySelectorAll('figure')];
  const findings=()=>items.map(f=>[f.querySelector('figcaption').textContent,f.querySelector('select').value,f.querySelector('input').value]);
  function count(){
    const rows=findings(), remaining=rows.filter(r=>r[1]==='Unreviewed').length;
    document.querySelector('output').textContent=(remaining || rows.some(r=>r[1]==='Rework') ? 'Review pending · ' : 'Reviewed · ')+remaining+' of '+rows.length+' unreviewed · '+rows.filter(r=>r[1]==='Rework').length+' for rework ';
  }
  count();document.addEventListener('change',count);
  document.querySelector('#gray').onclick=()=>document.body.classList.toggle('mono');
  document.querySelector('#log').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(findings(),null,2)],{type:'application/json'}));
    a.download='spillway-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  </script>`;
}
