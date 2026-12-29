// The game's own story files, loaded without a browser, and a made-up game for them to talk about.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../src/prototypes/underloom');
const server = await createServer({
  configFile: false,
  root: join(ROOT, '../../..'),
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  // Nobody can be drawn here, so whoever a scene sends for is whatever `globalThis.somebody` makes.
  plugins: [{ name: 'nobody', enforce: 'pre', transform: (code, id) => (id.endsWith('/scenes/outside.ts') ? 'export const outside = async () => () => {};' : id.endsWith('/people/people.ts') ? code.replace(/export (async )?function person\(/, 'export const person = async () => globalThis.somebody();\nexport async function drawn(') : id.endsWith('/sim/elements.ts') ? code.replace(/export (const|function) chemistry\b/, 'export const chemistry = () => ({ strokes: { line() {} } });\nexport $1 drawn') : undefined) }],
  optimizeDeps: { noDiscovery: true, include: [] },
});
export const load = (p) => server.ssrLoadModule('/src/prototypes/underloom/' + p);
export const close = () => server.close();

export const blank = () => ({
  area: 'world', spawn: 'start', lint: 0, notions: {}, log: {}, flags: {}, commissions: {}, room: '', bedRoom: '', knotRoom: '',
  stitches: [], keys: [], taken: {}, events: {}, doors: {}, rooms: {}, seen: {}, heads: {},
  kit: { patches: 0, spools: 0, tempers: 0, pockets: 0, pins: 0, worn: [], crooks: [], crook: 'crook', pages: [] },
  settings: {},
});
/** As much of a game as people ask about. `reads` collects every flag anybody asks for. */
export function make(save, room = 'selvage.town', { reads, body = {}, arms = null } = {}) {
  const watch = reads ? new Proxy(save.flags, { get: (t, k) => (typeof k === 'string' && reads.add(k), t[k]) }) : save.flags;
  const seen = { ...save, flags: watch };
  const node = new Proxy({ x: 0, y: 0, z: 0 }, { get: (t, k) => t[k] ?? (k === 'then' ? undefined : /^(length|distanceTo)(Sq|uared)?$/.test(String(k)) ? () => 1 : () => node) }); // any point: every method gives the point back
  const player = {
    hp: 5, hpMax: 5, lint: save.lint, pos: node, yaw: 0, cold: 0, thread: 6, threadMax: 6, pins: 3, pinsMax: 3,
    notions: new Map(Object.entries(save.notions)), stitches: new Set(save.stitches ?? []), carrying: arms, node: { visible: true }, heal() {}, freeze() {}, has: () => true, matter: {}, ...body,
  };
  const quiet = () => {};
  return {
    save: seen, player, time: 100, area: { id: 'world', room, spawns: {}, region: room.split('.')[0] },
    sound: { play: quiet, tension: quiet, boss: quiet }, fx: { burst: quiet, blow: quiet },
    ui: { toast: quiet, title: quiet, hint: quiet, busy: false, choose: async () => null, got: quiet, talk: async () => {}, fade: async () => {} },
    bus: { emit: quiet, on: () => quiet }, things: { tagged: () => [], near: () => [] }, signal: new AbortController().signal,
    camera: { aspect: 16 / 9 }, persist: quiet, hitstop: quiet, shake: quiet, scene: { add: quiet, remove: quiet }, done: (f) => (save.events[f] = 1), go: async () => true, world: null,
    // What a scene asks the room and the camera; there is neither here.
    rigging: { yaw: 0, pitch: 0, reset: quiet }, solids: { ray: () => null },
  };
}

const see = (...rooms) => (s) => rooms.forEach((r) => (s.seen[r] = 1));
const event = (...f) => (s) => f.forEach((x) => (s.events[x] = 1));
const flags = (o) => (s) => Object.assign(s.flags, o);
const learn = (...x) => (s) => s.stitches.push(...x);
const read = (...x) => (s) => x.forEach((p) => (s.kit.pages.push(p), (s.flags['page:' + p] = 1)));
/** The game from end to end, in the order most people will have it. Each step adds to the last. */
export const path = [
  ['waking', see('thrums.heap')],
  ['Thrums', see('thrums.combings', 'thrums.stair', 'thrums.knot', 'thrums.slipway'), learn('running'), event('#snarl')],
  ['Selvage', see('selvage.town'), event('#arrived')],
  ['Drifts', see('drifts.edge', 'drifts.fold', 'drifts.vent', 'drifts.walk'), learn('tacking')],
  ['Carder', event('#carder')],
  ['the hatch', flags({ 'wray.down': 1, 'scene.wray.hatch': 1 })],
  ['Creel', see('creel.foot', 'creel.counting', 'creel.lowracks', 'creel.highracks'), learn('ladder')],
  ['the Dowager', event('#dowager'), learn('catch')],
  ['the stitch caught', see('creel.run'), event('#caught')],
  ['Harness', see('harness.porch', 'harness.narthex', 'harness.refectory', 'harness.confessional', 'harness.crownstair', 'harness.stopped'), learn('bell'), read('stopped')],
  ['the Tuning Room', event('#tuned')],
  ['Provost', event('#provost'), learn('toll'), flags({ 'scene.provost.before': 1, 'scene.provost.after': 1 })],
  ['Mothwood', see('moth.eaves', 'moth.market', 'moth.farthing')],
  ['Dyeworks', see('dye.vents', 'dye.mixing', 'dye.prentice', 'dye.dryingloft', 'dye.tidemark'), read('tide'), learn('wick')],
  ['Dyer', event('#pumps', '#dyer')],
  ['Farthing home', event('#farthing', '#tinea')],
  ['Treadles', see('treadles.drygallery', 'treadles.chapel', 'treadles.lowroad'), learn('plumb'), event('#left', '#right'), read('lowroad')],
  ['Treadler', event('#treadler')],
  ['Cards', see('cards.index', 'cards.copyists', 'cards.reading', 'cards.misfile', 'cards.blanks'), learn('unpick'), read('misfile')],
  ['Reader', event('#reader')],
  ['Crown', see('crown.arch', 'crown.loft', 'crown.roost'), event('#kite')],
  ['Roll', see('roll.before', 'roll.office', 'roll.names')],
  ['the name', event('#truth')],
  ['the row', event('#row')],
  ['Reed', see('reed.armfoot', 'reed.rowend', 'reed.shed', 'reed.fell')],
  ['the Fell', event('#finisher')],
  ['after the end', event('#end')],
];
/** A save after this many of those steps, leaving out any that `skip` names. */
export function saveAt(n, skip = []) {
  const s = blank();
  path.slice(0, n + 1).forEach(([name, ...does]) => skip.includes(name) || does.forEach((f) => f(s)));
  return s;
}
