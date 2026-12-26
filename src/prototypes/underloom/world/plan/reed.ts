import type { RegionPlan } from '../types';

const reed: RegionPlan = {
  id: 'reed',
  title: 'The Reed',
  subtitle: 'The last row',
  palette: 'reed',
  music: 'reed',
  tint: 0xcfd2d6,
  rule: 'It beats, and you are in it. Every room moves on the same stroke, and the stroke is getting shorter.',
  was: 'No one has ever lived here.',
  mood: 'The Beat, from the inside. White, iron, and the whole town lit up on the other side of the bars.',
  flip: 'It is the flip. Everything you know is visible through the teeth of it, once, going past.',
  sees: ['armfoot: Selvage, north, through the bars', 'rowend: the Roll, down; the Crown, up', 'fell: the last row of the cloth, with everywhere in it'],
  box: { min: [-90, -30, 90], max: [90, 180, 230] },
  rooms: {
    armfoot: {
      name: 'Foot of the Arm', role: 'way', open: true, mins: 2, secs: 12, palette: 'reedOiler',
      idea: 'You ride the arm down out of the sky on the back-stroke, past every storey you know, and step off before it goes forward.',
    },
    dents: {
      name: 'The Dents', role: 'test', open: true, mins: 5, secs: 20, palette: 'reedDents',
      idea: 'Teeth of iron sixty metres high, a body\'s width apart, with threads between them. In, through, and out on the count of six.',
      life: { filament: 3 },
    },
    batten: {
      name: 'The Batten', role: 'test', open: true, mins: 5, secs: 20, bed: 'batten', palette: 'reedBatten',
      idea: 'The beam the teeth are set in, swinging. For half of every stroke the wall is the floor.',
      life: { shuttlejaw: 1, kite: 1 },
    },
    rowend: {
      name: 'The End of the Row', role: 'test', open: true, mins: 5, secs: 18, palette: 'reedChain',
      idea: 'Everyone you helped, one at a time, holding something for you for exactly one stroke.',
    },
    shed: {
      name: 'The Shed', role: 'way', open: true, mins: 2, secs: 14, bed: 'shed', palette: 'reedShed',
      idea: 'Threads above, threads below, and the air between them where the shuttle goes. Very bright. No sound at all.',
    },
    fell: {
      name: 'The Fell', role: 'boss', open: true, mins: 3, secs: 10, palette: 'reedFell',
      idea: 'The edge, where what has happened meets what hasn\'t. Mr Snell takes off his hat, his coat and his gloves, and folds them.',
      stands: { snell: 'The far end of the row.' },
      events: [{ flag: '#finisher', what: 'Last boss: Mr Snell, the Finisher, on a floor one row wide that gets longer as you fight. Fair, exact, and sorry.', needs: 'running+catch+unpick', mins: 16 }],
    },
    hook: {
      name: 'The Last Row', role: 'story', open: true, mins: 8, secs: 10, palette: 'reedValley',
      idea: 'The shears on the floor, your hook in your hand, and the whole cloth held on one thread. Three things you could do, and one more if you brought everyone.',
      stands: { shears: 'The great shears, where the endings begin.', edge: 'The edge of the cloth.', 'hook-cam': 'Where the last picture is taken from.', corner: 'Nine of them: the corners nobody is holding.' },
      events: [{ flag: '#end', what: 'Hold it: be the last stay, and nothing ever ends. Finish it: let it be cut, whole. Or tie off the edge with every knot you were taught and take it down uncut, and hang it outside in the wind.', needs: '#finisher', mins: 6 }],
    },
  },
  doors: [
    { id: 're-arm', a: 'crown.swordarm', b: 'armfoot', kind: 'lift', needs: '#row', looks: 'The arm. It has not moved while you have been looking. Then, after the Roll, it has.' },
    { id: 're-1', a: 'armfoot', b: 'dents', kind: 'arch' },
    { id: 're-2', a: 'dents', b: 'batten', kind: 'arch', needs: 'bias|ladder|catch+bell' },
    { id: 're-3', a: 'batten', b: 'rowend', kind: 'arch', needs: 'catch|bell' },
    { id: 're-4', a: 'rowend', b: 'shed', kind: 'arch', needs: 'tacking|catch|ladder' },
    { id: 're-5', a: 'shed', b: 'fell', kind: 'seal', needs: 'unpick', looks: 'The last knot, in red.' },
    { id: 're-6', a: 'fell', b: 'hook', kind: 'seal', needs: '#finisher' },
    { id: 're-7', a: 'shed', b: 'selvage.berth', kind: 'latch', from: 'shed', looks: 'The shuttle\'s own track, going out into the light.' },
  ],
};
export default reed;
